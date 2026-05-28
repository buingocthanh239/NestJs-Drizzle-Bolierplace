# Testing Patterns Reference — NestJS + Jest

> Quick reference for test patterns. See `.claude/rules/testing.md` for full rules.

## Test Pyramid

```
         ┌─────────┐
         │   E2E   │  5%   Full API request cycle
         ├─────────┤
         │  Integ  │  15%  Service + Repository + DB
         ├─────────┤
         │  Unit   │  80%  Service logic, isolated mocks
         └─────────┘
```

---

## Unit Test Pattern

### Service Test with Mocks

```typescript
import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException } from '@nestjs/common';

const mockCat = (): Cat => ({
  id: 'uuid-1',
  name: 'Whiskers',
  age: 3,
  breed: 'Persian',
  createdAt: new Date(),
  updatedAt: new Date(),
});

const mockAppLogger = () => ({
  forContext: jest.fn().mockReturnValue({
    log: jest.fn(),
    error: jest.fn(),
    warn: jest.fn(),
    debug: jest.fn(),
  }),
});

const mockCatRepository = () => ({
  create: jest.fn(),
  save: jest.fn(),
  findOneBy: jest.fn(),
  remove: jest.fn(),
  createQueryBuilder: jest.fn().mockReturnValue(mockQueryBuilder),
  parsePaginate: jest.fn(),
});

describe('CatService', () => {
  let service: CatService;
  let repository: ReturnType<typeof mockCatRepository>;

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CatService,
        { provide: AppLogger, useFactory: mockAppLogger },
        { provide: CatRepository, useFactory: mockCatRepository },
      ],
    }).compile();

    service = module.get<CatService>(CatService);
    repository = module.get(CatRepository);
  });

  describe('findOne()', () => {
    it('should return cat when found', async () => {
      // Arrange
      const cat = mockCat();
      repository.findOneBy.mockResolvedValue(cat);

      // Act
      const result = await service.findOne('uuid-1');

      // Assert
      expect(repository.findOneBy).toHaveBeenCalledWith({ id: 'uuid-1' });
      expect(result.id).toBe('uuid-1');
    });

    it('should throw NotFoundException when cat not found', async () => {
      repository.findOneBy.mockResolvedValue(null);

      await expect(service.findOne('missing')).rejects.toThrow(NotFoundException);
    });
  });
});
```

---

## E2E Test Pattern (Controller)

### Isolated Controller Test (Mock Service)

```typescript
import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';

const CAT_ID = '123e4567-e89b-12d3-a456-426614174000';

const mockCat = {
  id: CAT_ID,
  name: 'Whiskers',
  age: 3,
  breed: 'Persian',
};

const mockCatService = {
  create: jest.fn().mockResolvedValue(mockCat),
  findAll: jest.fn().mockResolvedValue({ items: [mockCat], total_items: 1 }),
  findOne: jest.fn().mockResolvedValue(mockCat),
  update: jest.fn().mockResolvedValue({ ...mockCat, name: 'Luna' }),
  remove: jest.fn().mockResolvedValue(undefined),
};

describe('CatController (e2e)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      controllers: [CatController],
      providers: [{ provide: CatService, useValue: mockCatService }],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(new ValidationPipe({ whitelist: true }));
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('POST /cats', () => {
    it('should create cat and return 201', () => {
      return request(app.getHttpServer())
        .post('/cats')
        .send({ name: 'Whiskers', age: 3, breed: 'Persian' })
        .expect(201)
        .expect((res) => {
          expect(res.body.id).toBe(mockCat.id);
        });
    });

    it('should return 400 for invalid input', () => {
      return request(app.getHttpServer())
        .post('/cats')
        .send({ name: '' })
        .expect(400);
    });
  });

  describe('GET /cats/:id', () => {
    it('should return cat by id', () => {
      return request(app.getHttpServer())
        .get(`/cats/${CAT_ID}`)
        .expect(200)
        .expect((res) => {
          expect(res.body.id).toBe(CAT_ID);
        });
    });

    it('should return 400 for invalid uuid', () => {
      return request(app.getHttpServer())
        .get('/cats/not-a-uuid')
        .expect(400);
    });
  });
});
```

---

## Integration Test Pattern (Database)

### Full Stack Test with Real Database

```typescript
import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import request from 'supertest';

describe('CatController (integration)', () => {
  let app: INestApplication;
  let catRepository: CatRepository;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [
        // Use test database configuration
        TypeOrmModule.forRoot({
          type: 'postgres',
          host: process.env.TEST_DB_HOST || 'localhost',
          port: parseInt(process.env.TEST_DB_PORT, 10) || 5433,
          username: process.env.TEST_DB_USERNAME || 'test',
          password: process.env.TEST_DB_PASSWORD || 'test',
          database: process.env.TEST_DB_NAME || 'card_identifier_test',
          entities: [Cat],
          synchronize: true, // OK for test DB only
        }),
        TypeOrmModule.forFeature([Cat]),
        CatModule,
      ],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }));
    await app.init();

    catRepository = moduleFixture.get<CatRepository>(CatRepository);
  });

  afterAll(async () => {
    await app.close();
  });

  beforeEach(async () => {
    // Clean up test data before each test
    await catRepository.delete({});
  });

  describe('POST /cats', () => {
    it('should create cat in database', async () => {
      const response = await request(app.getHttpServer())
        .post('/cats')
        .send({ name: 'Whiskers', age: 3, breed: 'Persian' })
        .expect(201);

      expect(response.body.data.id).toBeDefined();
      expect(response.body.data.name).toBe('Whiskers');

      // Verify in database
      const cat = await catRepository.findOneBy({ id: response.body.data.id });
      expect(cat).toBeDefined();
      expect(cat.name).toBe('Whiskers');
    });
  });

  describe('GET /cats', () => {
    it('should return paginated cats from database', async () => {
      // Seed test data
      await catRepository.save([
        { name: 'Cat1', age: 1, breed: 'Persian' },
        { name: 'Cat2', age: 2, breed: 'Siamese' },
      ]);

      const response = await request(app.getHttpServer())
        .get('/cats?page=1&limit=10')
        .expect(200);

      expect(response.body.data.items).toHaveLength(2);
      expect(response.body.data.total_items).toBe(2);
    });
  });
});
```

---

## Mock Factory Patterns

### Repository Mock

```typescript
export const createMockRepository = <T>() => ({
  find: jest.fn(),
  findOne: jest.fn(),
  findOneBy: jest.fn(),
  save: jest.fn(),
  create: jest.fn(),
  delete: jest.fn(),
  remove: jest.fn(),
  update: jest.fn(),
  createQueryBuilder: jest.fn(() => createMockQueryBuilder()),
  parsePaginate: jest.fn(),
});
```

### QueryBuilder Mock

```typescript
export const createMockQueryBuilder = () => ({
  where: jest.fn().mockReturnThis(),
  andWhere: jest.fn().mockReturnThis(),
  orWhere: jest.fn().mockReturnThis(),
  orderBy: jest.fn().mockReturnThis(),
  skip: jest.fn().mockReturnThis(),
  take: jest.fn().mockReturnThis(),
  leftJoinAndSelect: jest.fn().mockReturnThis(),
  select: jest.fn().mockReturnThis(),
  getOne: jest.fn(),
  getMany: jest.fn(),
  getManyAndCount: jest.fn(),
});
```

### Logger Mock

```typescript
export const createMockLogger = () => ({
  forContext: jest.fn().mockReturnValue({
    log: jest.fn(),
    error: jest.fn(),
    warn: jest.fn(),
    debug: jest.fn(),
    verbose: jest.fn(),
  }),
});
```

---

## Test Structure (AAA Pattern)

```typescript
it('should [expected behavior] when [condition]', async () => {
  // Arrange — Setup test data and mocks
  const input = { name: 'Test', age: 3 };
  repository.save.mockResolvedValue({ id: '1', ...input });

  // Act — Execute the code being tested
  const result = await service.create(input);

  // Assert — Verify the outcome
  expect(result.id).toBe('1');
  expect(repository.save).toHaveBeenCalledWith(expect.objectContaining(input));
});
```

---

## Naming Convention

```typescript
// Pattern: should [expected] when [condition]

// Good
'should return cat when found'
'should throw NotFoundException when cat not found'
'should create cat with valid input'
'should return 400 for invalid uuid'

// Bad
'works'
'test cat'
'error handling'
```

---

## Anti-Patterns

| Pattern | Problem | Fix |
|---------|---------|-----|
| Testing internals | Breaks on refactor | Test public behavior |
| Shared state | Tests affect each other | Reset in beforeEach |
| Over-mocking | False confidence | Mock only external deps |
| No assertions | Test always passes | Assert outcomes |
| Magic values | Hard to understand | Use named constants |
| Testing framework | Wastes time | Trust NestJS/TypeORM |

---

## Coverage Thresholds

```json
// package.json jest config
{
  "coverageThreshold": {
    "global": {
      "branches": 80,
      "functions": 80,
      "lines": 80,
      "statements": 80
    }
  }
}
```

---

## Commands

```bash
yarn test                           # Run all unit tests
yarn test -- --testPathPattern=cat  # Run specific test file
yarn test:watch                     # Watch mode
yarn test:cov                       # Coverage report
yarn test:e2e                       # E2E tests
```

---

## When to Write Integration Tests

| Scenario | Unit Test | Integration Test |
|----------|-----------|------------------|
| Service business logic | Yes | No |
| Repository queries | Mock | Yes (verify SQL) |
| Controller validation | Yes | Optional |
| Full request cycle | No | Yes |
| External API calls | Mock | Contract test |
| Auth flow | Mock | Yes |
| Database transactions | Mock | Yes |

### External System Tests

For systems like `@ikameglobal/slteam-sdk` (auth):
- **Unit tests**: Mock the SDK entirely
- **Integration tests**: Use SDK's test/sandbox mode if available
- **Contract tests**: Verify SDK responses match expected schema

```typescript
// Mock auth for unit tests
const mockAuthService = {
  validateToken: jest.fn().mockResolvedValue({ userId: 'test-user' }),
};

// Integration test with real auth (sandbox mode)
describe('Auth Integration', () => {
  it('should validate real token in sandbox mode', async () => {
    // Only run in CI with test credentials
    if (!process.env.AUTH_SLTEAM_TEST_TOKEN) {
      return;
    }
    // ...
  });
});
```
