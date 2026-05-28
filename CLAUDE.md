# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
yarn install          # install dependencies
yarn start:dev        # development watch mode
yarn build            # production build
yarn lint             # ESLint auto-fix
yarn format           # Prettier

yarn test                                      # unit tests
yarn test -- --testPathPattern=cat.service     # single test file
yarn test:e2e                                  # E2E tests
yarn test:cov                                  # coverage
```

### Drizzle

```bash
yarn drizzle:generate   # generate SQL migration files from schema changes
yarn drizzle:migrate    # apply pending migrations
yarn drizzle:push       # push schema directly to DB (dev only, no migration files)
yarn drizzle:studio     # open Drizzle Studio GUI
yarn drizzle:drop       # drop a migration
```

The Drizzle schema lives in `src/database/schema/` (one file per table). After any schema change, run `yarn drizzle:generate` then `yarn drizzle:migrate`. Migration files are output to `src/database/migrations/`.

### Releases

```bash
yarn release           # auto bump based on commits
yarn release:patch / :minor / :major
yarn release:dry-run   # preview without committing
```

## Environment Variables

Copy `.env.example` to `.env.development`. Key variables:

| Variable | Description |
|---|---|
| `NODE_ENV` | `development`, `production`, `test` |
| `APP_PORT` | Server port (default `3000`) |
| `APP_NAME` | Application name |
| `ALLOWED_ORIGINS` | Comma-separated CORS origins |
| `LOG_LEVEL` | Pino log level (`trace`/`debug`/`info`/`warn`/`error`/`fatal`) |
| `MASKED_FIELDS` | Comma-separated field names to redact from logs (e.g. `password,token,secret`) |
| `DATABASE_URL` | PostgreSQL connection string (e.g. `postgresql://user:pass@host:5432/db`) |

Env files are loaded in order: `.env.<NODE_ENV>` then `.env` (without override). Swagger UI is available at `http://localhost:<PORT>/api/v1/docs` only in `development`.

## Architecture

### Request lifecycle

1. **Helmet** — security headers
2. **Pino HTTP** (`LoggerModule`) — structured logging, assigns `x-request-id`
3. **`VersionHeaderMiddleware`** — appends `x-backend-version` to every response
4. **`ValidationPipe`** — strips unknown fields (`whitelist: true`, `forbidNonWhitelisted: true`), transforms DTOs
5. **`TimeoutInterceptor`** — global request timeout
6. **Controller → Service → Repository**
7. **`TransformInterceptor`** — wraps success responses in `SuccessResponse<T>`
8. **`HttpExceptionFilter`** — catches `HttpException`, returns `ErrorResponse`

### Authentication & Authorization

Auth infrastructure exists (`RolesGuard`, `@Roles()`, `@Public()`) but **no global `AuthGuard` is registered** in the current boilerplate. Add it in `app.module.ts` providers when wiring auth.

### Response shape

All endpoints return a consistent envelope (`src/common/base/response.ts`):

```json
{ "success": true, "status_code": 200, "request_id": "...", "messages": ["ok"], "data": {} }
```

Errors follow the same shape plus a `path` field; `success` is `false`.

Paginated responses use `PaginationDataResponse<T>` with `items`, `total_items`, `total_pages`, `current_page`, `items_per_page`, `item_count`. Pagination defaults: `page=1`, `perPage=10`, max `100`.

### Module pattern

New feature modules live under `src/modules/<feature>/` and follow the Cat module layout:

```
cat/
├── cat.module.ts
├── controllers/cat.controller.ts
├── services/cat.service.ts
├── repositories/cat.repository.ts   # extends DrizzleRepositoryBase<Model>
└── dto/
    ├── inputs/   # extends FindAllQueryBase for list queries
    └── outputs/  # static fromEntity / fromEntities helpers
```

Modules do **not** need to import `DrizzleModule` — it is `@Global()`. Register new modules in `src/app.module.ts`.

### Base classes

- **`DrizzleRepositoryBase<TSelect>`** (`src/common/base/repository.ts`) — wraps a Drizzle table. Provides `findById`, `findOne`, `findMany`, `paginate`, `create`, `update`, `deleteById`, `count`, `exists`. Repositories call `super(txHost, tableRef)` in the constructor, injecting `TransactionHost<DbTransactionAdapter>` from `@nestjs-cls/transactional`.
- **`FindAllQueryBase`** (`src/common/base/query.ts`) — base DTO for paginated list queries; exposes `page` and `perPage` with validation.
- **`DrizzleModule`** is `@Global()`, so the Drizzle instance is available everywhere. Transactions are managed via `ClsPluginTransactional` from `@nestjs-cls/transactional`.

### Database — Drizzle ORM

The schema lives in `src/database/schema/` — one file per table using `pgTable` from `drizzle-orm/pg-core`. Shared columns (`id`, `createdAt`, `updatedAt`) are defined in `base.schem.ts` as `BaseFieldSchema` and spread into each table. `DrizzleModule` creates a `pg.Pool` and wraps it with `drizzle()` from `drizzle-orm/node-postgres`. Connection string comes from `configService.get('database').url` (mapped from `DATABASE_URL`).

Model type aliases (e.g. `CatModel`) are derived via `typeof table.$inferSelect` in the repository file, keeping types in sync with the schema automatically.

### HttpClientService

`HttpClientModule` (`src/core/http/`) provides a global `HttpClientService` that wraps `@nestjs/axios`. It automatically propagates `x-request-id`, logs request/response timing via structured Pino logs, and sanitizes sensitive fields from logged bodies using the `MASKED_FIELDS` config. Use it for all outbound HTTP calls instead of raw Axios.

### Swagger decorators

Use the custom decorators in `src/core/docs/decorators/` instead of raw Swagger decorators:

- **`@CustomApiSuccessResponse({ dataModel, description, summary, status })`** — single-object success
- **`@CustomApiPaginationResponse({ dataModel, description, summary, status })`** — paginated success

### Configuration

Configs are registered via `registerAs` in `src/config/` and validated with `class-validator` at startup. Access typed via `ConfigService<AllConfigType>`. The root type is `AllConfigType` in `src/config/config.type.ts`.

### Logging

`LoggerModule` is `@Global()`. Inject `AppLogger` anywhere:

```ts
private logger = this.appLogger.forContext(MyService.name);
this.logger.log('message', { extra: 'context' });
this.logger.error('failed', error, { userId });
```

Production logs are JSON; development uses `pino-pretty`. Fields listed in `MASKED_FIELDS` are automatically redacted.

### Request context

`ContextModule` (backed by `nestjs-cls`) stores the request ID. Inject `ContextService` and call `getRequestId()` to access it within a request.

## Commit conventions

Format: `<type>(<scope>): <subject>` (max 100 chars).

Allowed types: `feat`, `fix`, `update`, `refactor`, `docs`, `style`, `test`, `chore`, `perf`, `ci`, `revert`, `wip`.

The pre-commit hook runs `lint-staged` (ESLint + Prettier on staged `.ts` files) before every commit.
