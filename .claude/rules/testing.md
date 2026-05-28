# Testing Standards — NestJS + Jest

## Testing Pyramid
```
         [E2E Tests]         ← Few, slow, full request cycle
       [Integration Tests]   ← Some, test module interaction
     [Unit Tests]            ← Many, fast, isolated logic
```

## Requirements
- Unit test coverage: **minimum 80%**
- All new features must have tests
- All bug fixes must have a regression test
- Tests run in CI before any merge

---

## Test File Organization

```
src/
├── modules/
│   └── cat/
│       ├── services/
│       │   ├── cat.service.ts
│       │   └── cat.service.spec.ts      # Unit test (co-located)
│       └── controllers/
│           └── cat.controller.ts
│
test/                                     # E2E tests
├── jest-e2e.json
├── app.e2e-spec.ts
└── cats.e2e-spec.ts
```

### Naming Convention
| Type | Pattern | Location |
|------|---------|----------|
| Unit test | `{name}.spec.ts` | Same folder as source |
| E2E test | `{feature}.e2e-spec.ts` | `test/` folder |

---

## Unit Test Pattern

### Service Test

```typescript
// src/modules/cat/services/cat.service.spec.ts
import { Test, TestingModule } from '@nestjs/testing';
import { CatService } from './cat.service';
import { CatRepository } from '../repositories/cat.repository';
import { NotFoundException } from '@nestjs/common';

describe('CatService', () => {
  let service: CatService;
  let repository: jest.Mocked<CatRepository>;

  beforeEach(async () => {
    const mockRepository = {
      findOne: jest.fn(),
      find: jest.fn(),
      save: jest.fn(),
      delete: jest.fn(),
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

  describe('findById', () => {
    it('should return cat when found', async () => {
      // Arrange
      const mockCat = { id: '1', name: 'Tom', breed: 'Persian' };
      repository.findOne.mockResolvedValue(mockCat);

      // Act
      const result = await service.findById('1');

      // Assert
      expect(result).toEqual(mockCat);
      expect(repository.findOne).toHaveBeenCalledWith({ where: { id: '1' } });
    });

    it('should throw NotFoundException when cat not found', async () => {
      // Arrange
      repository.findOne.mockResolvedValue(null);

      // Act & Assert
      await expect(service.findById('999')).rejects.toThrow(NotFoundException);
    });
  });

  describe('create', () => {
    it('should create and return new cat', async () => {
      // Arrange
      const input = { name: 'Tom', breed: 'Persian' };
      const savedCat = { id: '1', ...input, createdAt: new Date() };
      repository.save.mockResolvedValue(savedCat);

      // Act
      const result = await service.create(input);

      // Assert
      expect(result).toEqual(savedCat);
      expect(repository.save).toHaveBeenCalledWith(expect.objectContaining(input));
    });
  });
});
```

### Test Structure: AAA Pattern

```typescript
it('should [expected behavior] when [condition]', async () => {
  // Arrange — Set up test data and mocks
  const input = { ... };
  mockService.method.mockResolvedValue(expected);

  // Act — Execute the code being tested
  const result = await service.method(input);

  // Assert — Verify the outcome
  expect(result).toEqual(expected);
  expect(mockService.method).toHaveBeenCalledWith(input);
});
```

---

## Mocking Patterns

### Mock Repository Factory

```typescript
// test/utils/mock-repository.ts
export type MockRepository<T = any> = Partial<Record<keyof Repository<T>, jest.Mock>>;

export const createMockRepository = <T = any>(): MockRepository<T> => ({
  find: jest.fn(),
  findOne: jest.fn(),
  save: jest.fn(),
  delete: jest.fn(),
  update: jest.fn(),
  create: jest.fn(),
  createQueryBuilder: jest.fn(() => ({
    where: jest.fn().mockReturnThis(),
    andWhere: jest.fn().mockReturnThis(),
    orderBy: jest.fn().mockReturnThis(),
    skip: jest.fn().mockReturnThis(),
    take: jest.fn().mockReturnThis(),
    getMany: jest.fn(),
    getOne: jest.fn(),
    getManyAndCount: jest.fn(),
  })),
});
```

### Mock Logger

```typescript
// test/utils/mock-logger.ts
export const createMockLogger = () => ({
  forContext: jest.fn().mockReturnValue({
    log: jest.fn(),
    error: jest.fn(),
    warn: jest.fn(),
    debug: jest.fn(),
  }),
});
```

### Usage

```typescript
import { createMockRepository, createMockLogger } from '@test/utils';

beforeEach(async () => {
  const module = await Test.createTestingModule({
    providers: [
      CatService,
      { provide: CatRepository, useValue: createMockRepository() },
      { provide: AppLogger, useValue: createMockLogger() },
    ],
  }).compile();
});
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
  let authToken: string;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    
    // Apply same pipes as main.ts
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );

    await app.init();

    // Get auth token for protected routes
    // authToken = await getTestToken();
  });

  afterAll(async () => {
    await app.close();
  });

  describe('GET /cats', () => {
    it('should return paginated cats', () => {
      return request(app.getHttpServer())
        .get('/cats')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200)
        .expect((res) => {
          expect(res.body.success).toBe(true);
          expect(res.body.data).toHaveProperty('items');
          expect(res.body.data).toHaveProperty('total_items');
        });
    });

    it('should return 401 without auth token', () => {
      return request(app.getHttpServer())
        .get('/cats')
        .expect(401);
    });
  });

  describe('POST /cats', () => {
    it('should create a new cat', () => {
      const createCatDto = { name: 'Tom', breed: 'Persian' };

      return request(app.getHttpServer())
        .post('/cats')
        .set('Authorization', `Bearer ${authToken}`)
        .send(createCatDto)
        .expect(201)
        .expect((res) => {
          expect(res.body.success).toBe(true);
          expect(res.body.data).toHaveProperty('id');
          expect(res.body.data.name).toBe(createCatDto.name);
        });
    });

    it('should return 400 for invalid input', () => {
      return request(app.getHttpServer())
        .post('/cats')
        .set('Authorization', `Bearer ${authToken}`)
        .send({ name: '' }) // Invalid: name too short
        .expect(400)
        .expect((res) => {
          expect(res.body.success).toBe(false);
          expect(res.body.messages).toBeDefined();
        });
    });
  });

  describe('GET /cats/:id', () => {
    it('should return cat by id', async () => {
      // First create a cat
      const createRes = await request(app.getHttpServer())
        .post('/cats')
        .set('Authorization', `Bearer ${authToken}`)
        .send({ name: 'Tom', breed: 'Persian' });

      const catId = createRes.body.data.id;

      // Then fetch it
      return request(app.getHttpServer())
        .get(`/cats/${catId}`)
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200)
        .expect((res) => {
          expect(res.body.data.id).toBe(catId);
        });
    });

    it('should return 404 for non-existent cat', () => {
      return request(app.getHttpServer())
        .get('/cats/00000000-0000-0000-0000-000000000000')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(404);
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

# Run E2E for specific feature
yarn test:e2e -- --testPathPattern=cats
```

---

## Test Coverage Thresholds

```javascript
// jest.config.js
module.exports = {
  coverageThreshold: {
    global: {
      branches: 80,
      functions: 80,
      lines: 80,
      statements: 80,
    },
  },
  collectCoverageFrom: [
    'src/**/*.ts',
    '!src/**/*.module.ts',
    '!src/**/*.dto.ts',
    '!src/**/*.entity.ts',
    '!src/main.ts',
    '!src/**/*.spec.ts',
  ],
};
```

---

## Best Practices

### Do
- ✅ Test one thing per test case
- ✅ Use descriptive test names
- ✅ Follow AAA pattern (Arrange-Act-Assert)
- ✅ Mock external dependencies
- ✅ Test error cases and edge cases
- ✅ Keep tests fast and isolated

### Don't
- ❌ Test private methods directly
- ❌ Test framework code (NestJS, TypeORM)
- ❌ Share state between tests
- ❌ Use real database in unit tests
- ❌ Hardcode test data inline (use factories)
- ❌ Skip tests without reason

---

## Test Naming Convention

```typescript
describe('ServiceName', () => {
  describe('methodName', () => {
    it('should [expected behavior] when [condition]', () => {});
    it('should throw [ErrorType] when [condition]', () => {});
  });
});
```

Examples:
```typescript
it('should return user when found', () => {});
it('should throw NotFoundException when user does not exist', () => {});
it('should create order with calculated total', () => {});
it('should send email notification after order creation', () => {});
```
