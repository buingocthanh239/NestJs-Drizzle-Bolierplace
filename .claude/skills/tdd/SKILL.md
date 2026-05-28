---
name: Test-Driven Development
description: Write tests before code using RED-GREEN-REFACTOR cycle for NestJS
---

# Test-Driven Development Skill

## Overview

TDD transforms testing from an afterthought into the foundation of development. Tests are proof that code works correctly.

## When to Invoke

- Writing new features
- Fixing bugs (Prove-It pattern)
- When asked to write tests
- Before any implementation work

---

## Core Cycle: RED-GREEN-REFACTOR

### RED Phase

Write a test that describes expected behavior. **It must fail.**

```typescript
// src/modules/cat/services/cat.service.spec.ts
describe('CatService', () => {
  describe('findById', () => {
    it('should return cat when found', async () => {
      // Arrange
      const mockCat = { id: '1', name: 'Tom', breed: 'Persian' };
      repository.findOne.mockResolvedValue(mockCat);

      // Act
      const result = await service.findById('1');

      // Assert
      expect(result).toEqual(mockCat);
    });
  });
});
```

Run: `yarn test` → Should **FAIL**

### GREEN Phase

Write **minimal** code to pass the test. No extras.

```typescript
// src/modules/cat/services/cat.service.ts
@Injectable()
export class CatService {
  constructor(private readonly catRepository: CatRepository) {}

  async findById(id: string): Promise<Cat> {
    const cat = await this.catRepository.findOne({ where: { id } });
    if (!cat) {
      throw new NotFoundException(`Cat with ID ${id} not found`);
    }
    return cat;
  }
}
```

Run: `yarn test` → Should **PASS**

### REFACTOR Phase

Improve code while keeping tests green.

Run: `yarn test` → Should still **PASS**

---

## NestJS Test Setup Pattern

### Service Test Setup

```typescript
import { Test, TestingModule } from '@nestjs/testing';
import { CatService } from './cat.service';
import { CatRepository } from '../repositories/cat.repository';
import { AppLogger } from '@/core/logger/app-logger.service';

describe('CatService', () => {
  let service: CatService;
  let repository: jest.Mocked<CatRepository>;

  const mockRepository = {
    find: jest.fn(),
    findOne: jest.fn(),
    save: jest.fn(),
    delete: jest.fn(),
    create: jest.fn(),
    createQueryBuilder: jest.fn(),
  };

  const mockLogger = {
    forContext: jest.fn().mockReturnValue({
      log: jest.fn(),
      error: jest.fn(),
      warn: jest.fn(),
      debug: jest.fn(),
    }),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CatService,
        { provide: CatRepository, useValue: mockRepository },
        { provide: AppLogger, useValue: mockLogger },
      ],
    }).compile();

    service = module.get<CatService>(CatService);
    repository = module.get(CatRepository);

    // Reset mocks
    jest.clearAllMocks();
  });

  // Tests here...
});
```

### Controller Test Setup

```typescript
import { Test, TestingModule } from '@nestjs/testing';
import { CatController } from './cat.controller';
import { CatService } from '../services/cat.service';

describe('CatController', () => {
  let controller: CatController;
  let service: jest.Mocked<CatService>;

  const mockService = {
    findById: jest.fn(),
    findAll: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [CatController],
      providers: [{ provide: CatService, useValue: mockService }],
    }).compile();

    controller = module.get<CatController>(CatController);
    service = module.get(CatService);
  });

  // Tests here...
});
```

---

## Prove-It Pattern (Bug Fixes)

### Step 1: Write Failing Test

```typescript
it('should throw NotFoundException when cat not found (bug #456)', async () => {
  // Arrange
  repository.findOne.mockResolvedValue(null);

  // Act & Assert
  await expect(service.findById('non-existent')).rejects.toThrow(
    NotFoundException,
  );
});
```

### Step 2: Verify Failure

Run test → Confirms bug exists

### Step 3: Fix Bug

```typescript
async findById(id: string): Promise<Cat> {
  const cat = await this.catRepository.findOne({ where: { id } });
  if (!cat) {
    throw new NotFoundException(`Cat with ID ${id} not found`);
  }
  return cat;
}
```

### Step 4: Verify Pass

Run test → Confirms fix works

### Step 5: Run Full Suite

```bash
yarn test  # No regressions
```

---

## Test Pyramid

```
         ┌─────────┐
         │   E2E   │  5%  — Critical user flows (yarn test:e2e)
         │  Tests  │       Full HTTP cycle
         ├─────────┤
         │ Integr. │  15% — Service + Repository + DB
         │  Tests  │       Real database
         ├─────────┤
         │  Unit   │  80% — Service logic, mocked deps
         │  Tests  │       Milliseconds (yarn test)
         └─────────┘
```

---

## Test Structure: AAA Pattern

```typescript
it('should calculate total with discount', async () => {
  // Arrange — Setup
  const order = { items: [{ price: 100 }, { price: 50 }], discount: 10 };
  repository.findOne.mockResolvedValue(order);

  // Act — Execute
  const result = await service.calculateTotal('order-1');

  // Assert — Verify
  expect(result).toBe(140); // (100 + 50) - 10
});
```

---

## NestJS Mocking Patterns

### Mock Repository with QueryBuilder

```typescript
const createMockQueryBuilder = () => ({
  where: jest.fn().mockReturnThis(),
  andWhere: jest.fn().mockReturnThis(),
  orWhere: jest.fn().mockReturnThis(),
  orderBy: jest.fn().mockReturnThis(),
  skip: jest.fn().mockReturnThis(),
  take: jest.fn().mockReturnThis(),
  leftJoinAndSelect: jest.fn().mockReturnThis(),
  getMany: jest.fn(),
  getOne: jest.fn(),
  getManyAndCount: jest.fn(),
});

const mockRepository = {
  find: jest.fn(),
  findOne: jest.fn(),
  save: jest.fn(),
  delete: jest.fn(),
  create: jest.fn((dto) => dto),
  createQueryBuilder: jest.fn(() => createMockQueryBuilder()),
};
```

### Mock ConfigService

```typescript
const mockConfigService = {
  get: jest.fn((key: string) => {
    const config = {
      'app.port': 3000,
      'database.host': 'localhost',
    };
    return config[key];
  }),
};
```

### Mock External Service

```typescript
const mockPaymentService = {
  charge: jest.fn(),
  refund: jest.fn(),
};

// In test
mockPaymentService.charge.mockResolvedValue({ id: 'txn_123', status: 'success' });
```

---

## E2E Test Pattern

```typescript
// test/cats.e2e-spec.ts
import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import * as request from 'supertest';
import { AppModule } from '../src/app.module';

describe('CatController (e2e)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();

    // Apply same config as main.ts
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );

    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  describe('POST /cats', () => {
    it('should create a new cat', () => {
      return request(app.getHttpServer())
        .post('/cats')
        .send({ name: 'Tom', breed: 'Persian' })
        .expect(201)
        .expect((res) => {
          expect(res.body.success).toBe(true);
          expect(res.body.data).toHaveProperty('id');
          expect(res.body.data.name).toBe('Tom');
        });
    });

    it('should return 400 for invalid input', () => {
      return request(app.getHttpServer())
        .post('/cats')
        .send({ name: '' }) // Invalid
        .expect(400)
        .expect((res) => {
          expect(res.body.success).toBe(false);
        });
    });
  });
});
```

---

## Test Commands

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

## Naming Conventions

```typescript
// Pattern: should [expected behavior] when [condition]

// ✅ Good
'should return cat when found'
'should throw NotFoundException when cat does not exist'
'should create order with calculated total'
'should apply discount when order exceeds threshold'

// ❌ Bad
'works correctly'
'test user creation'
'handles error'
```

---

## Anti-Patterns

| Pattern | Problem | Solution |
|---------|---------|----------|
| Testing internals | Breaks on refactor | Test behavior, not implementation |
| Flaky tests | Erodes trust | Use deterministic data |
| Over-mocking | False confidence | Test real interactions where possible |
| Shared mutable state | Tests affect each other | Reset in beforeEach |
| Testing NestJS/TypeORM | Wasted effort | Only test your code |
| No error case tests | Incomplete coverage | Test exceptions and edge cases |

---

## Verification Checklist

- [ ] All new code has tests
- [ ] Bug fixes have reproduction tests
- [ ] Tests describe behavior (readable names)
- [ ] No skipped tests
- [ ] Coverage maintained (minimum 80%)
- [ ] Full suite passes: `yarn test`
- [ ] E2E tests pass: `yarn test:e2e`
