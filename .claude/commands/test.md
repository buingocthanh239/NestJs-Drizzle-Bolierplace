---
name: test
description: Write tests using TDD patterns — tests are proof of correctness
---

# /test — Test-Driven Development

> "Tests are proof, not afterthought."

## Purpose

Write tests that prove code works correctly. Use the RED-GREEN-REFACTOR cycle for new features and the Prove-It pattern for bug fixes.

## For New Features: RED-GREEN-REFACTOR

### RED: Write Failing Test First

```typescript
// src/modules/user/services/user.service.spec.ts
import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException } from '@nestjs/common';
import { UserService } from './user.service';
import { UserRepository } from '../repositories/user.repository';

describe('UserService', () => {
  let service: UserService;
  let repository: jest.Mocked<UserRepository>;

  beforeEach(async () => {
    const mockRepository = {
      findOne: jest.fn(),
      save: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UserService,
        { provide: UserRepository, useValue: mockRepository },
      ],
    }).compile();

    service = module.get<UserService>(UserService);
    repository = module.get(UserRepository);
  });

  describe('findById', () => {
    it('should return user when found', async () => {
      // Arrange
      const mockUser = { id: 'uuid-123', email: 'test@test.com', name: 'Test' };
      repository.findOne.mockResolvedValue(mockUser);

      // Act
      const result = await service.findById('uuid-123');

      // Assert
      expect(result).toBeDefined();
      expect(result.id).toBe('uuid-123');
      expect(repository.findOne).toHaveBeenCalledWith({ where: { id: 'uuid-123' } });
    });

    it('should throw NotFoundException when user does not exist', async () => {
      // Arrange
      repository.findOne.mockResolvedValue(null);

      // Act & Assert
      await expect(service.findById('non-existent'))
        .rejects.toThrow(NotFoundException);
    });
  });
});
```

Run tests — **they should fail** (proves nothing is implemented yet):
```bash
yarn test -- --testPathPattern=user.service
```

### GREEN: Write Minimal Code to Pass

```typescript
// src/modules/user/services/user.service.ts
@Injectable()
export class UserService {
  constructor(private readonly userRepository: UserRepository) {}

  async findById(id: string): Promise<User> {
    const user = await this.userRepository.findOne({ where: { id } });
    if (!user) {
      throw new NotFoundException(`User with ID ${id} not found`);
    }
    return user;
  }
}
```

Run tests — **they should pass**:
```bash
yarn test -- --testPathPattern=user.service
```

### REFACTOR: Improve While Green

Clean up code while keeping tests passing:
- Better naming
- Extract helpers
- Add Output DTO transformation

---

## For Bug Fixes: Prove-It Pattern

### Step 1: Write Test That Reproduces the Bug

```typescript
it('should not duplicate items when adding to cart twice (regression #123)', async () => {
  // Arrange
  const cartService = module.get<CartService>(CartService);
  
  // Act - This should FAIL with the current buggy code
  await cartService.addItem('product-uuid', 1);
  await cartService.addItem('product-uuid', 1);
  
  const cart = await cartService.getCart();

  // Assert
  expect(cart.items).toHaveLength(1);
  expect(cart.items[0].quantity).toBe(2);
});
```

### Step 2: Verify Test Fails

Run the test — confirm it **fails** (proving the bug exists).

### Step 3: Fix the Bug

```typescript
async addItem(productId: string, quantity: number): Promise<void> {
  const existing = await this.cartItemRepository.findOne({
    where: { productId, cartId: this.cartId },
  });
  
  if (existing) {
    existing.quantity += quantity;  // Fix: increment instead of duplicate
    await this.cartItemRepository.save(existing);
  } else {
    const item = this.cartItemRepository.create({ productId, quantity, cartId: this.cartId });
    await this.cartItemRepository.save(item);
  }
}
```

### Step 4: Verify Test Passes

Run the test — confirm it **passes** (proving the fix works).

### Step 5: Run Full Suite

```bash
yarn test  # Ensure no regressions
```

---

## Test Pyramid

| Level | Percentage | Speed | Scope | Command |
|-------|------------|-------|-------|---------|
| **Unit** | 80% | ms | Single service/function | `yarn test` |
| **Integration** | 15% | seconds | API + DB | `yarn test:e2e` |
| **E2E** | 5% | minutes | Full user flows | `yarn test:e2e` |

---

## NestJS Testing Commands

```bash
# Run all unit tests
yarn test

# Run specific test file
yarn test -- --testPathPattern=cat.service

# Run tests in watch mode
yarn test:watch

# Run with coverage
yarn test:cov

# Run E2E tests
yarn test:e2e
```

---

## Writing Good Tests

### Arrange-Act-Assert Pattern

```typescript
it('should calculate total with discount', async () => {
  // Arrange — setup
  const order = { items: [{ price: 100 }], discountPercent: 10 };
  repository.findOne.mockResolvedValue(order);

  // Act — execute
  const total = await service.calculateTotal('order-id');

  // Assert — verify
  expect(total).toBe(90);
});
```

### DAMP Over DRY

Tests should be **Descriptive And Meaningful Phrases**. Each test reads independently:

```typescript
// ✅ DAMP — clear and independent
it('should throw BadRequestException when password shorter than 8 characters', async () => {
  const input = { email: 'test@test.com', password: 'short' };
  
  await expect(service.register(input))
    .rejects.toThrow(BadRequestException);
});

// ❌ Too DRY — requires reading shared setup
it('should reject short password', () => {
  expect(validate(shortPassword)).toBe(false);
});
```

### Descriptive Test Names

```typescript
// ✅ Good — describes behavior
'should throw NotFoundException when user does not exist'
'should increment quantity when adding existing product to cart'
'should return paginated results with correct metadata'

// ❌ Bad — vague
'works correctly'
'handles error'
'test user'
```

### One Behavior Per Test

```typescript
// ✅ Good — focused
it('should validate email format', () => { ... });
it('should throw when email is empty', () => { ... });

// ❌ Bad — testing multiple things
it('should validate email', () => {
  expect(validate('')).toBe(false);      // required
  expect(validate('bad')).toBe(false);   // format
  expect(validate('a@b.c')).toBe(true);  // valid
});
```

---

## NestJS Mocking Patterns

### Mock Repository

```typescript
const mockRepository = {
  find: jest.fn(),
  findOne: jest.fn(),
  save: jest.fn(),
  create: jest.fn(),
  delete: jest.fn(),
  createQueryBuilder: jest.fn(() => ({
    where: jest.fn().mockReturnThis(),
    andWhere: jest.fn().mockReturnThis(),
    orderBy: jest.fn().mockReturnThis(),
    skip: jest.fn().mockReturnThis(),
    take: jest.fn().mockReturnThis(),
    getMany: jest.fn(),
    getManyAndCount: jest.fn(),
  })),
};
```

### Mock Logger

```typescript
const mockLogger = {
  forContext: jest.fn().mockReturnValue({
    log: jest.fn(),
    error: jest.fn(),
    warn: jest.fn(),
    debug: jest.fn(),
  }),
};
```

### Test Module Setup

```typescript
beforeEach(async () => {
  const module: TestingModule = await Test.createTestingModule({
    providers: [
      CatService,
      { provide: CatRepository, useValue: mockRepository },
      { provide: AppLogger, useValue: mockLogger },
    ],
  }).compile();

  service = module.get<CatService>(CatService);
});
```

---

## Anti-Patterns to Avoid

| Anti-Pattern | Problem | Fix |
|--------------|---------|-----|
| Testing internals | Breaks on refactor | Test inputs/outputs only |
| Flaky tests | Erodes trust | Use deterministic data, isolate state |
| Over-mocking | False confidence | Prefer real implementations |
| Snapshot abuse | Large diffs ignored | Use for rare cases only |
| Shared state | Tests affect each other | Reset state in beforeEach |

---

## Verification Checklist

- [ ] All new behaviors have tests
- [ ] Bug fixes have reproduction tests
- [ ] Test names describe behavior
- [ ] No skipped or disabled tests
- [ ] Coverage maintained or improved
- [ ] Full test suite passes
