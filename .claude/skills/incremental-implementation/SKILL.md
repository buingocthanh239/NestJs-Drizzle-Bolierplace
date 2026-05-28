---
name: Incremental Implementation
description: Build NestJS features in thin vertical slices with continuous verification
---

# Incremental Implementation Skill

## Philosophy

> "The simplest thing that could work."

Build in thin vertical slices. Each increment leaves the system working and testable.

---

## When to Apply

**Use this skill when:**
- Multi-file changes (entity, repository, service, controller, DTOs)
- New NestJS modules/features
- Refactoring work
- Any change > 100 lines

**Skip for:**
- Single-file, small changes
- Simple bug fixes
- Configuration updates

---

## The Increment Cycle

```
┌─────────────────────────────────────────┐
│  1. Pick smallest complete piece        │
│                 ↓                       │
│  2. Write failing test (RED)            │
│                 ↓                       │
│  3. Implement minimal code (GREEN)      │
│                 ↓                       │
│  4. Refactor if needed                  │
│                 ↓                       │
│  5. Run all tests (yarn test)           │
│                 ↓                       │
│  6. Commit with clear message           │
│                 ↓                       │
│  7. Repeat for next piece               │
└─────────────────────────────────────────┘
```

---

## NestJS Vertical Slices

### Example: Building a Cat Module

Each slice delivers end-to-end functionality:

```
Slice 1: Entity + Migration
         └── Cat entity extends EntityBase
         └── Migration creates table
         └── yarn migration:run

Slice 2: Repository + Basic Query
         └── CatRepository extends RepositoryBase
         └── findById() method
         └── Unit test for repository

Slice 3: Service + findById
         └── CatService with findById()
         └── NotFoundException handling
         └── Unit test for service

Slice 4: Controller GET /cats/:id
         └── CatController.findOne()
         └── CatOutput DTO
         └── Swagger decorators
         └── E2E test

Slice 5: POST /cats endpoint
         └── CreateCatInput DTO with validation
         └── Service.create() method
         └── Controller.create()
         └── Tests

Slice 6: Pagination GET /cats
         └── FindCatsInput with page/limit
         └── Repository.findAll() with QueryBuilder
         └── Service + Controller
         └── Tests
```

### Anti-Pattern: Horizontal Slices

```
❌ Task 1: Create all entities
❌ Task 2: Create all repositories  
❌ Task 3: Create all services
❌ Task 4: Create all controllers

Problem: Nothing works until everything is done
```

---

## Slicing Strategies

### 1. Happy Path First

```
Slice 1: Basic CRUD works (no validation errors)
Slice 2: Add input validation
Slice 3: Add error handling (NotFoundException, etc.)
Slice 4: Add edge cases (empty results, pagination)
```

### 2. Risk-First

```
Slice 1: Complex/uncertain piece (e.g., external API integration)
Slice 2: Dependent pieces (build on verified foundation)
Slice 3: Polish (now safe to invest time)
```

### 3. Contract-First

```
Slice 1: Define DTOs (input/output contracts)
Slice 2: Controller with stub service (returns mock data)
Slice 3: Implement service with real logic
Slice 4: Add repository queries
```

---

## Rules

### The 100-Line Rule

> Test before writing more than ~100 lines.

If you've written 100+ lines without running tests, stop and verify.

```bash
yarn test
yarn build  # Ensure it compiles
```

### Touch Only What's Needed

> Don't refactor adjacent code. Don't add unrequested features.

Stay focused on the current task.

### Keep It Building

> Project must compile and tests must pass after each increment.

```bash
# After each increment:
yarn build    # Must succeed
yarn test     # Must pass
yarn lint     # Must pass
```

Never leave the codebase broken between commits.

### Feature Flags via Config

```typescript
// Use ConfigService for feature toggles
@Injectable()
export class FeatureService {
  constructor(private configService: ConfigService<AllConfigType>) {}

  async processOrder(order: Order) {
    const useNewPricing = this.configService.get('features.newPricing', { infer: true });
    
    if (useNewPricing) {
      return this.calculateNewPricing(order);
    }
    return this.calculateLegacyPricing(order);
  }
}
```

### Safe Defaults

New code defaults to conservative, disabled behavior:
- New features off by default
- New permissions denied by default
- New validations strict by default

```typescript
// ✅ Safe default - strict validation
@IsString()
@IsNotEmpty()
@MaxLength(100)
name: string;

// ✅ Safe default - permission denied
if (!user.permissions.includes(requiredPermission)) {
  throw new ForbiddenException();
}
```

### Rollback-Friendly

Each increment should be independently revertable:

```bash
# If this commit breaks something, revert just this
git revert HEAD
```

---

## NestJS Increment Checklist

### Adding a New Entity

```
[ ] 1. Create entity extending EntityBase
[ ] 2. Add to module's TypeOrmModule.forFeature([])
[ ] 3. Generate migration: yarn migration:generate src/database/migrations/CreateXxx
[ ] 4. Run migration: yarn migration:run
[ ] 5. Verify: yarn build
```

### Adding a New Endpoint

```
[ ] 1. Create/update Input DTO with class-validator
[ ] 2. Create/update Output DTO with fromEntity()
[ ] 3. Add repository method (if needed)
[ ] 4. Add service method with tests
[ ] 5. Add controller method with Swagger decorators
[ ] 6. Add E2E test
[ ] 7. Verify: yarn test && yarn test:e2e
```

### Adding a New Module

```
[ ] 1. Create module folder: src/modules/xxx/
[ ] 2. Create entity + migration
[ ] 3. Create repository extending RepositoryBase
[ ] 4. Create service with logger
[ ] 5. Create controller with Swagger
[ ] 6. Create xxx.module.ts
[ ] 7. Register in app.module.ts
[ ] 8. Add tests
[ ] 9. Verify full suite
```

---

## Red Flags

**Stop and reassess if you're:**

- Writing > 100 lines without testing
- Mixing unrelated changes in one commit
- Expanding scope mid-task
- Breaking the build between increments
- Creating abstractions "for later"
- Touching files outside the task scope
- Skipping input validation "temporarily"
- Committing without running `yarn test`

---

## Commit Strategy

Each increment = one commit:

```bash
# Good: Atomic, focused commits
git commit -m "feat(cats): add Cat entity with migration"
git commit -m "feat(cats): add CatRepository with findById"
git commit -m "feat(cats): add CatService with unit tests"
git commit -m "feat(cats): add GET /cats/:id endpoint"
git commit -m "feat(cats): add POST /cats endpoint with validation"

# Bad: Large, unfocused commits
git commit -m "Add cats feature"  # 500 lines across 15 files
```

---

## When Stuck

If an increment fails:

1. **Stop** — Don't push through
2. **Diagnose** — What specifically failed?
   ```bash
   yarn test --verbose
   yarn build  # Check TypeScript errors
   ```
3. **Reduce scope** — Can you make a smaller increment?
4. **Check patterns** — Review `.claude/rules/` for guidance
5. **Ask for help** — If truly blocked

---

## Verification Commands

After each increment:

```bash
# Must all pass
yarn build          # TypeScript compiles
yarn lint           # Code style
yarn test           # Unit tests
yarn test:e2e       # E2E tests (for endpoint changes)
```

---

## Verification Checklist

After each increment:

- [ ] `yarn build` succeeds
- [ ] `yarn lint` passes
- [ ] `yarn test` passes
- [ ] `yarn test:e2e` passes (if endpoint changed)
- [ ] Commit is atomic and focused
- [ ] Message follows conventional commits
- [ ] No console.log or debug code left
- [ ] DTOs have proper validation
- [ ] Swagger docs updated
