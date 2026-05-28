---
name: review
description: Five-axis code review for comprehensive quality assessment
---

# /review — Code Review Command

> "Measure twice, cut once."

## Description

Perform a thorough five-axis code review of specified files, a feature, or a pull request.

## Usage

Tell Claude: "Review [file/PR/feature]" or "Do a code review of [changes]"

## Five-Axis Review Framework

### 1. Correctness

- [ ] Does the code do what it's supposed to do?
- [ ] Are edge cases handled?
- [ ] Are error conditions properly handled with `HttpException` subclasses?
- [ ] Are TypeORM queries correct (no N+1, proper joins)?
- [ ] Are transactions used where multiple operations need atomicity?

### 2. Readability

- [ ] Code follows style guide (`.claude/rules/code-style.md`)
- [ ] Variable and function names are descriptive (camelCase)
- [ ] No unnecessary complexity or duplication
- [ ] Functions are small and focused (single responsibility)
- [ ] NestJS patterns are clear (modules, DI, decorators)

### 3. Architecture

- [ ] Follows NestJS module pattern: Controller → Service → Repository
- [ ] Entities extend `EntityBase`
- [ ] Repositories extend `RepositoryBase`
- [ ] DTOs properly defined (inputs with validation, outputs with `fromEntity`)
- [ ] No business logic in controllers
- [ ] Proper separation of concerns

### 4. Security

- [ ] No hardcoded secrets or credentials
- [ ] Input validation present (class-validator decorators)
- [ ] Authentication/authorization checks in place (`@Public()`, `@Roles()`)
- [ ] No SQL injection vulnerabilities (use QueryBuilder params)
- [ ] Sensitive data not logged
- [ ] See `.claude/rules/security.md` for full checklist

### 5. Performance

- [ ] No N+1 query problems (use relations or QueryBuilder joins)
- [ ] Pagination used for list queries
- [ ] Indexes considered for frequently queried columns
- [ ] No unnecessary data fetching (select specific columns when needed)
- [ ] Expensive operations not blocking request thread

---

## NestJS-Specific Checklist

### Module Structure
- [ ] Module registered in `app.module.ts`
- [ ] Services and repositories properly exported if used by other modules
- [ ] TypeORM entities registered with `TypeOrmModule.forFeature()`

### Controller
- [ ] Routes follow REST conventions (`/api/v1/resources`)
- [ ] Proper HTTP status codes used
- [ ] Swagger decorators: `@ApiTags()`, `@CustomApiSuccessResponse()`
- [ ] `@Public()` used for unauthenticated routes
- [ ] `@Roles()` with `RolesGuard` for role-based access

### Service
- [ ] Business logic properly encapsulated
- [ ] Uses `AppLogger` for logging with context
- [ ] Throws appropriate `HttpException` subclasses
- [ ] No direct database access (use repository)

### Repository
- [ ] Extends `RepositoryBase<Entity>`
- [ ] Uses `parsePaginate()` for paginated queries
- [ ] QueryBuilder uses parameterized queries (`:param`)
- [ ] No raw SQL in business logic

### DTOs
- [ ] Input DTOs have class-validator decorators
- [ ] Output DTOs have `@ApiProperty()` decorators
- [ ] Output DTOs have static `fromEntity()` / `fromEntities()` methods
- [ ] Column names use snake_case in decorators where needed

### Testing
- [ ] Unit tests cover new logic (80% coverage target)
- [ ] Edge cases and error conditions tested
- [ ] Tests use `Test.createTestingModule()` pattern
- [ ] Mocks properly set up for dependencies
- [ ] See `.claude/rules/testing.md`

---

## Review Commands

```bash
# Check what changed
git diff HEAD~1

# Check specific file history
git log -p -- src/modules/[module]/services/[service].ts

# Run tests to verify
yarn test

# Run lint
yarn lint

# Build to check for TypeScript errors
yarn build
```

---

## Output Format

Provide feedback using these severity levels:

| Level | Icon | Meaning |
|-------|------|---------|
| **Critical** | 🔴 | Must fix before merge — bugs, security issues |
| **Warning** | 🟡 | Should fix — potential issues, code smells |
| **Suggestion** | 🟢 | Nice to have — improvements, best practices |
| **Good** | ✅ | Highlight what's done well |

### Example Output

```markdown
## Code Review: CatService

### 🔴 Critical
- `cat.service.ts:45` — Missing null check before accessing `cat.owner.name`, will throw if cat has no owner

### 🟡 Warning  
- `cat.repository.ts:30` — N+1 query detected. Use `relations: ['owner']` or QueryBuilder join

### 🟢 Suggestion
- `create-cat.input.ts:12` — Consider adding `@MaxLength(100)` to name field

### ✅ Good
- Clean service structure with proper DI
- Good use of Output DTO transformation
- Comprehensive test coverage
```

## Next Step

After review is addressed, run `/build` to verify fixes or proceed to merge.
