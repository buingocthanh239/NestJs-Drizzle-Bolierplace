---
name: build
description: Implement tasks incrementally using TDD and vertical slices
---

# /build — Incremental Implementation

> "The simplest thing that could work."

## Purpose

Implement tasks one at a time using Test-Driven Development. Each increment leaves the system in a working, testable state.

## Prerequisites

- A plan exists (documented requirements or task list)
- Understanding of task acceptance criteria
- Familiarity with NestJS module patterns

## Workflow

### For Each Task

#### Step 1: Load Context

```
1. Read the task's acceptance criteria
2. Identify relevant existing code and patterns in src/modules/
3. Understand types, entities, and DTOs involved
4. Check base classes: EntityBase, RepositoryBase
```

#### Step 2: RED — Write Failing Test

```typescript
// src/modules/cat/services/cat.service.spec.ts
import { Test, TestingModule } from '@nestjs/testing';
import { CatService } from './cat.service';
import { CatRepository } from '../repositories/cat.repository';

describe('CatService', () => {
  let service: CatService;
  let repository: jest.Mocked<CatRepository>;

  beforeEach(async () => {
    const mockRepository = {
      create: jest.fn(),
      save: jest.fn(),
      findOne: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CatService,
        { provide: CatRepository, useValue: mockRepository },
      ],
    }).compile();

    service = module.get<CatService>(CatService);
    repository = module.get(CatRepository);
  });

  it('should create a cat and return it', async () => {
    // Arrange
    const input = { name: 'Tom', breed: 'Persian' };
    const savedCat = { id: 'uuid-123', ...input, createdAt: new Date() };
    repository.create.mockReturnValue(savedCat);
    repository.save.mockResolvedValue(savedCat);

    // Act
    const result = await service.create(input);

    // Assert
    expect(result.id).toBeDefined();
    expect(result.name).toBe('Tom');
  });
});
```

Run test — confirm it **fails**:
```bash
yarn test -- --testPathPattern=cat.service
```

#### Step 3: GREEN — Minimal Implementation

```typescript
// src/modules/cat/services/cat.service.ts
@Injectable()
export class CatService {
  constructor(private readonly catRepository: CatRepository) {}

  async create(input: CreateCatInput): Promise<Cat> {
    const cat = this.catRepository.create(input);
    return this.catRepository.save(cat);
  }
}
```

Run test — confirm it **passes**:
```bash
yarn test -- --testPathPattern=cat.service
```

#### Step 4: REFACTOR — Improve Code Quality

```typescript
// Clean up while keeping tests green
// - Improve naming
// - Add proper typing
// - Use Output DTO transformation
```

Run tests — confirm they **still pass**.

#### Step 5: Verify & Commit

```bash
# Run full test suite
yarn test

# Run build
yarn build

# Run lint
yarn lint

# Commit with clear message
git add .
git commit -m "feat(cat): add create cat functionality"
```

#### Step 6: Mark Complete

Update task status in your tracking system or document.

### Rules

| Rule | Why |
|------|-----|
| **100-line limit** | Test before writing more than ~100 lines |
| **Touch only what's needed** | Don't refactor adjacent code |
| **Keep it building** | Project must compile after each increment |
| **Extend base classes** | Use `EntityBase` for entities, `RepositoryBase` for repos |
| **Follow module pattern** | Controller → Service → Repository → Entity |
| **Rollback-friendly** | Each increment should be independently revertable |

### When Stuck

If a step fails:

1. **Stop** — Don't push through broken code
2. **Diagnose** — Use `/debug` to find root cause
3. **Fix** — Address the actual problem
4. **Guard** — Add test to prevent recurrence
5. **Resume** — Continue from where you stopped

## Red Flags

Stop and reassess if you find yourself:

- Writing > 100 lines without testing
- Mixing unrelated changes in one commit
- Expanding scope mid-task
- Breaking the build between increments
- Creating abstractions "for later"
- Bypassing NestJS patterns (DI, guards, interceptors)

## NestJS Verification

Before marking complete:

```bash
# Unit tests pass
yarn test

# Build succeeds
yarn build

# Lint passes
yarn lint

# E2E tests pass (if applicable)
yarn test:e2e
```

## Output

- Working, tested code following NestJS patterns
- Updated task tracking with completed items
- Clean git history with atomic commits (conventional commit format)

## Next Step

After all tasks complete, run `/review` for final quality check.
