---
name: debug
description: Systematic debugging and error recovery — find root cause, not symptoms
---

# /debug — Debugging & Error Recovery

> "Fix root causes, not symptoms."

## Purpose

Systematically diagnose and fix errors in NestJS applications. Stop feature work, preserve evidence, find root cause, add guards, then resume.

## The Stop-the-Line Rule

When unexpected failures occur:

1. **STOP** — Halt feature work immediately
2. **PRESERVE** — Save error messages, Pino logs, stack traces
3. **DIAGNOSE** — Follow the 6-step triage process
4. **FIX** — Address root cause, not symptoms
5. **GUARD** — Add tests to prevent recurrence
6. **RESUME** — Only continue after verification

---

## 6-Step Triage Process

### Step 1: Reproduce

Make the failure happen reliably.

```bash
# Run the failing test
yarn test -- --testPathPattern="cat.service"

# Run specific test by name
yarn test -- --testNamePattern="should throw NotFoundException"

# Run E2E test
yarn test:e2e -- --testPathPattern="cats"

# Start dev server and test manually
yarn start:dev
# Then use Swagger UI at http://localhost:3000/api/v1/docs
```

**If not reproducible**, investigate:
- Timing/race conditions in async operations
- Environment differences (check `.env` vs `.env.development`)
- Database state (run migrations: `yarn migration:run`)
- Mock setup issues in tests

### Step 2: Localize

Identify which NestJS layer fails:

| Layer | Symptoms | Check |
|-------|----------|-------|
| **Controller** | HTTP 4xx/5xx, wrong status codes | Route decorators, pipes, param validation |
| **Guard** | 401/403 errors | `AuthGuard`, `RolesGuard`, `@Public()` decorator |
| **Interceptor** | Response format wrong | `TransformInterceptor`, response transformation |
| **Pipe** | Validation errors | `ValidationPipe`, class-validator decorators |
| **Service** | Business logic errors | Service methods, thrown `HttpException` |
| **Repository** | Query errors, wrong data | TypeORM queries, QueryBuilder, relations |
| **Entity** | Schema issues | TypeORM decorators, column types, relations |
| **Database** | Constraint violations | Migrations, foreign keys, indexes |
| **External** | Auth SDK failures | `@ikameglobal/slteam-sdk` config |
| **DI** | Injection errors | Module imports, provider registration |

**Use `git bisect` for regressions:**

```bash
git bisect start
git bisect bad HEAD
git bisect good <last-known-good-commit>
# Git will guide you to the breaking commit
```

### Step 3: Reduce

Strip away unrelated elements using Pino logger:

```typescript
// In Service — add debug logging
@Injectable()
export class CatService {
  private logger = this.appLogger.forContext(CatService.name);

  async findById(id: string): Promise<Cat> {
    this.logger.debug('findById called', { id });
    
    const cat = await this.catRepository.findOne({ where: { id } });
    this.logger.debug('Repository result', { found: !!cat, catId: cat?.id });
    
    if (!cat) {
      this.logger.warn('Cat not found', { id });
      throw new NotFoundException(`Cat with ID ${id} not found`);
    }
    
    return cat;
  }
}
```

```typescript
// In Repository — debug QueryBuilder
async findWithOwner(id: string): Promise<Cat | null> {
  const qb = this.createQueryBuilder('cat')
    .leftJoinAndSelect('cat.owner', 'owner')
    .where('cat.id = :id', { id });
  
  // Debug: log the generated SQL
  console.log('[DEBUG] SQL:', qb.getSql());
  console.log('[DEBUG] Parameters:', qb.getParameters());
  
  return qb.getOne();
}
```

### Step 4: Fix Root Cause

**Fix the actual problem, not the symptom:**

| Symptom | Bad Fix | Good Fix |
|---------|---------|----------|
| `NotFoundException` thrown | Add `?.` everywhere | Check repository query returns data |
| N+1 query detected | Cache results | Use `relations` or QueryBuilder `leftJoinAndSelect` |
| Validation error 400 | Remove validator | Fix DTO or input data |
| 401 Unauthorized | Skip auth with `@Public()` | Fix token or `AuthGuard` config |
| TypeORM QueryFailedError | Catch and ignore | Fix query or migration |
| Circular dependency | `forwardRef()` everywhere | Restructure modules |

### Step 5: Guard Against Recurrence

Write a NestJS test that catches this specific failure:

```typescript
// src/modules/cat/services/cat.service.spec.ts
describe('CatService', () => {
  let service: CatService;
  let repository: jest.Mocked<CatRepository>;

  beforeEach(async () => {
    const mockRepository = {
      findOne: jest.fn(),
      find: jest.fn(),
      save: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CatService,
        { provide: CatRepository, useValue: mockRepository },
        { provide: AppLogger, useValue: { forContext: () => ({ debug: jest.fn(), warn: jest.fn(), error: jest.fn() }) } },
      ],
    }).compile();

    service = module.get<CatService>(CatService);
    repository = module.get(CatRepository);
  });

  it('should throw NotFoundException when cat does not exist (regression #123)', async () => {
    // Arrange — setup that caused the original bug
    repository.findOne.mockResolvedValue(null);

    // Act & Assert — the fix prevents this from returning undefined
    await expect(service.findById('non-existent-id'))
      .rejects.toThrow(NotFoundException);
  });

  it('should not return duplicate items when querying with relations (regression #456)', async () => {
    // Arrange
    const cats = [
      { id: '1', name: 'Tom' },
      { id: '2', name: 'Jerry' },
    ];
    repository.find.mockResolvedValue(cats);

    // Act
    const result = await service.findAll();

    // Assert — guard against duplicates
    const ids = result.map(c => c.id);
    expect(ids).toEqual([...new Set(ids)]);
  });
});
```

### Step 6: Verify End-to-End

```bash
# Run the specific regression test
yarn test -- --testPathPattern="cat.service" --testNamePattern="regression"

# Run all unit tests
yarn test

# Run E2E tests
yarn test:e2e

# Build (catches TypeScript errors)
yarn build

# Lint
yarn lint

# Start dev and test manually via Swagger
yarn start:dev
```

---

## NestJS Error-Specific Triage Trees

### Test Failure

```
Test fails
├── Jest assertion error
│   ├── Expected HttpException not thrown → Check service throws correctly
│   ├── Mock not called → Verify mock setup and DI
│   └── Wrong response shape → Check DTO transformation
├── DI Error
│   ├── "Cannot resolve dependency" → Check module imports/providers
│   └── Circular dependency → Use forwardRef or restructure
├── TypeORM Error
│   ├── "Entity not found" → Register entity in module
│   └── "Column not found" → Check entity decorators
└── Timeout
    ├── Async not awaited → Add missing await
    └── Database connection → Check test DB config
```

### Build/Compilation Error

```
Build fails
├── TypeScript error
│   ├── Type mismatch → Fix types, check DTO/Entity types
│   ├── Missing import → Add import statement
│   └── Decorator error → Check decorator syntax
├── Module not found
│   ├── Package missing → yarn add [package]
│   └── Path alias wrong → Check tsconfig.json paths
└── NestJS CLI error
    └── Check nest-cli.json configuration
```

### Runtime Error

```
Runtime error
├── HTTP Error Response
│   ├── 400 Bad Request → Check ValidationPipe, DTO validators
│   ├── 401 Unauthorized → Check AuthGuard, token, @Public()
│   ├── 403 Forbidden → Check RolesGuard, @Roles()
│   ├── 404 Not Found → Check route exists, NotFoundException thrown
│   ├── 409 Conflict → Check ConflictException (duplicate)
│   └── 500 Internal → Check logs, unhandled exception
├── TypeORM Error
│   ├── QueryFailedError → Check SQL, constraints, migrations
│   ├── EntityNotFoundError → Check findOneOrFail usage
│   └── Connection error → Check DATABASE_* env vars
├── Validation Error
│   ├── class-validator → Check DTO decorators
│   └── Pipe error → Check custom pipes
└── DI Error at runtime
    └── Check lazy loading, dynamic modules
```

### Database/Migration Error

```
Database error
├── Migration failed
│   ├── "relation already exists" → Check migration order
│   ├── "column does not exist" → Run pending migrations
│   └── Foreign key violation → Check data integrity
├── Query error
│   ├── N+1 detected → Use relations or QueryBuilder join
│   ├── Slow query → Add indexes, check EXPLAIN
│   └── Wrong data → Debug QueryBuilder with getSql()
└── Connection error
    ├── Check DATABASE_HOST, DATABASE_PORT
    └── Check PostgreSQL is running
```

---

## Debugging Tools

### Pino Logger (Preferred)

```typescript
// Use AppLogger instead of console.log
@Injectable()
export class CatService {
  private logger = this.appLogger.forContext(CatService.name);

  constructor(private readonly appLogger: AppLogger) {}

  async create(input: CreateCatInput): Promise<Cat> {
    this.logger.log('Creating cat', { name: input.name });
    
    try {
      const cat = await this.catRepository.save(input);
      this.logger.log('Cat created', { catId: cat.id });
      return cat;
    } catch (error) {
      this.logger.error('Failed to create cat', error, { input });
      throw error;
    }
  }
}
```

### TypeORM Query Debugging

```typescript
// Log generated SQL
const qb = this.catRepository
  .createQueryBuilder('cat')
  .leftJoinAndSelect('cat.owner', 'owner')
  .where('cat.id = :id', { id });

// In development, log the query
if (process.env.NODE_ENV === 'development') {
  console.log('SQL:', qb.getSql());
  console.log('Params:', qb.getParameters());
}
```

### NestJS Debug Mode

```bash
# Start with debug mode (attach debugger)
yarn start:debug

# Debug tests
yarn test:debug

# Debug specific test file
node --inspect-brk node_modules/.bin/jest --testPathPattern=cat.service --runInBand
```

### Check Request Context

```typescript
// In controller — log request details
@Get(':id')
async findOne(
  @Param('id') id: string,
  @CurrentUser() user: IUserInfo,
) {
  this.logger.debug('findOne request', { 
    catId: id, 
    userId: user.id,
    requestId: this.contextService.getRequestId(),
  });
  return this.catService.findById(id);
}
```

---

## Common NestJS Issues & Fixes

| Issue | Cause | Fix |
|-------|-------|-----|
| "Nest can't resolve dependencies" | Missing provider/import | Add to module's `providers` or `imports` |
| "No metadata found for Entity" | Entity not registered | Add to `TypeOrmModule.forFeature([Entity])` |
| "Cannot read property of undefined" | DI not working | Check constructor injection, module setup |
| Circular dependency detected | Modules depend on each other | Use `forwardRef()` or restructure |
| Validation always fails | Wrong pipe config | Check `ValidationPipe` in `main.ts` |
| Auth always returns 401 | Guard misconfigured | Check `AuthModule.register()` config |
| Response missing wrapper | Interceptor not applied | Check `TransformInterceptor` is global |

---

## Common Rationalizations (Avoid These)

| Excuse | Reality |
|--------|---------|
| "It works on my machine" | Check `.env` differences, database state |
| "It's just flaky" | Flaky tests have root causes — fix async/mocks |
| "Let's just retry" | Retries hide real problems |
| "It's a third-party issue" | Still need to handle gracefully with try-catch |
| "We'll fix it later" | Tech debt compounds — fix now |
| "Just add `?.` everywhere" | Masks the real null source — find why it's null |

---

## Output

- Root cause identified and fixed
- Regression test added using NestJS testing patterns
- All tests passing (`yarn test`)
- Build succeeds (`yarn build`)
- Clear commit message explaining the fix

## Next Step

After fixing, continue with `/build` or run `/review` for verification.
