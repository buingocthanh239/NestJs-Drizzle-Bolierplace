# NestJS Pre-Deployment Checklist

## Code Quality

### Controllers
- [ ] All routes have proper HTTP method decorators
- [ ] Route parameters validated with `ParseUUIDPipe`, `ParseIntPipe`
- [ ] Query parameters use `FindAllQueryBase` (`page`, `perPage`) for list endpoints
- [ ] Swagger decorators complete (`@ApiTags`, `@CustomApiSuccessResponse` or `@CustomApiPaginationResponse`)
- [ ] No business logic in controllers — delegated to services
- [ ] Proper HTTP status codes returned

### Services
- [ ] Business logic properly encapsulated
- [ ] All dependencies injected via constructor
- [ ] Errors thrown using NestJS `HttpException` subclasses
- [ ] Logging added for important operations (`AppLogger`)
- [ ] No direct `PrismaService` access — use repositories

### Repositories
- [ ] Extends `PrismaRepositoryBase<T>`
- [ ] Constructor calls `super(prisma.<model>)` — passes Prisma model delegate
- [ ] Model type alias defined in repository file (e.g. `export type CatModel = { ... }`)
- [ ] List queries use `this.paginate()` from base class
- [ ] Prisma `where`/`orderBy` objects used — no raw SQL string concatenation
- [ ] `include` used to load relations instead of N+1 patterns

### Prisma Schema
- [ ] Models use `@id @default(uuid())` for primary keys
- [ ] Column names snake_cased via `@map("snake_case")`
- [ ] Table names snake_cased via `@@map("snake_case")`
- [ ] `createdAt` / `updatedAt` present on all models
- [ ] Relations defined correctly
- [ ] `yarn prisma:generate` run after any schema change

### DTOs
- [ ] Input DTOs have `class-validator` decorators
- [ ] List query DTOs extend `FindAllQueryBase`
- [ ] Snake_case query params mapped with `@Expose({ name: 'snake_case' })`
- [ ] Output DTOs import from `src/generated/prisma/client`
- [ ] Output DTOs have `@ApiProperty` decorators
- [ ] `fromEntity()` / `fromEntities()` static methods for transformation
- [ ] No sensitive fields exposed (tokens, internal IDs)

### Module
- [ ] No `TypeOrmModule.forFeature()` — `PrismaModule` is global
- [ ] `PrismaService` injected only via repositories
- [ ] Module registered in `AppModule`

---

## Security

### Authentication
- [ ] `AuthGuard` applied globally or per controller
- [ ] Public routes marked with `@Public()`
- [ ] `@CurrentUser()` used to access authenticated user
- [ ] Token validation working

### Authorization
- [ ] `@Roles()` decorator used where needed
- [ ] `RolesGuard` applied to protected routes
- [ ] Resource ownership verified in service layer

### Input Validation
- [ ] `ValidationPipe` configured globally (`whitelist: true`, `forbidNonWhitelisted: true`, `transform: true`)
- [ ] All user inputs validated with `class-validator`
- [ ] File upload size/type restricted (if applicable)

### General Security
- [ ] No secrets in code — use environment variables
- [ ] Helmet middleware enabled
- [ ] CORS configured correctly (`ALLOWED_ORIGINS` env var)
- [ ] No sensitive data in logs (`MASKED_FIELDS` env var configured)
- [ ] Prisma parameterized queries used (no raw SQL string interpolation)

---

## Database

### Prisma Schema
- [ ] All schema changes reflected in `prisma/schema.prisma`
- [ ] `yarn prisma:generate` run after schema changes
- [ ] New migration created with `yarn prisma:migrate`
- [ ] Migration tested (apply and verify data integrity)
- [ ] No breaking changes without a data migration plan

### Performance
- [ ] `include` / `select` used to fetch only required fields
- [ ] Pagination used for all list queries (`this.paginate()`)
- [ ] No N+1 queries — use nested `include` instead of looping
- [ ] Connection pooling configured (`@prisma/adapter-pg`)

---

## Configuration

### Environment Variables
- [ ] All required env vars documented in `.env.example`
- [ ] Configs validated at startup via `class-validator`
- [ ] Different configs for dev/test/prod
- [ ] `DATABASE_URL` set correctly per environment

### Module Setup
- [ ] Feature modules registered in `AppModule`
- [ ] `PrismaModule` is `@Global()` — no need to import per module
- [ ] `LoggerModule` and `ContextModule` are `@Global()`
- [ ] Circular dependencies resolved

---

## Error Handling

### Exception Handling
- [ ] `HttpExceptionFilter` registered globally
- [ ] All errors return consistent envelope format
- [ ] Appropriate HTTP status codes used
- [ ] Error messages user-friendly (no stack traces in prod)
- [ ] Prisma `PrismaClientKnownRequestError` handled (e.g. unique constraint P2002)

### Logging
- [ ] `AppLogger` used (never `console.log`)
- [ ] `this.logger = this.appLogger.forContext(ClassName.name)` in constructor
- [ ] Error logging includes context (`userId`, `resourceId`, etc.)
- [ ] `MASKED_FIELDS` configured to redact sensitive fields
- [ ] Request ID included in all logs via `ContextService`

---

## Testing

### Unit Tests
- [ ] Services have unit tests (`.spec.ts` co-located)
- [ ] Minimum 80% coverage
- [ ] Edge cases and error paths covered
- [ ] Repository mocked with `jest.fn()` — no real DB in unit tests

### E2E Tests
- [ ] Critical CRUD paths covered
- [ ] Auth flows tested
- [ ] Validation error responses tested (400)
- [ ] 404 scenarios tested
- [ ] Paginated list responses tested

### Test Infrastructure
- [ ] Tests run in CI
- [ ] Tests isolated (no shared state between tests)
- [ ] Tests deterministic

---

## API Documentation

### Swagger
- [ ] All endpoints documented
- [ ] `@ApiTags` on every controller
- [ ] Request body schemas via `@ApiProperty` on input DTOs
- [ ] Response schemas via `@ApiProperty` on output DTOs
- [ ] `@ApiNotFoundResponse` / `@ApiBadRequestResponse` on relevant routes
- [ ] Authentication requirements shown (`@ApiBearerAuth`)
- [ ] Swagger UI accessible at `/api/v1/docs` in development

---

## Performance

### Application
- [ ] `TimeoutInterceptor` configured
- [ ] `TransformInterceptor` wraps all success responses
- [ ] Graceful shutdown implemented (`OnModuleDestroy` in `PrismaService`)

### Database
- [ ] Query complexity acceptable (no full-table scans on large tables)
- [ ] Connection pool sized appropriately via `@prisma/adapter-pg`

---

## Deployment

### Build
- [ ] `yarn build` succeeds with no TypeScript errors
- [ ] `yarn lint` passes with no ESLint errors
- [ ] All tests pass (`yarn test`, `yarn test:e2e`)

### Runtime
- [ ] Health check endpoint working (`/health`)
- [ ] Version endpoint working
- [ ] Logs accessible and structured (JSON in production)

### Database
- [ ] `yarn prisma:migrate:deploy` run before deployment
- [ ] Rollback plan documented
- [ ] Database backup taken before destructive migrations

---

## Final Checks

- [ ] Code reviewed
- [ ] Documentation updated
- [ ] CHANGELOG updated
- [ ] Version bumped
- [ ] All CI checks passing
