# Clean Code — NestJS & TypeScript

## Variables

### Use meaningful, pronounceable names
```typescript
// ❌ Bad
const yyyymmdstr = new Date().toISOString();
const u = await this.userRepo.findOneBy({ id });

// ✅ Good
const currentDate = new Date().toISOString();
const user = await this.userRepository.findOneBy({ id });
```

### Use searchable names (no magic numbers)
```typescript
// ❌ Bad
if (cats.length > 100) { ... }
setTimeout(cleanup, 86400000);

// ✅ Good
const MAX_CATS_PER_PAGE = 100;
const MILLISECONDS_PER_DAY = 24 * 60 * 60 * 1000;

if (cats.length > MAX_CATS_PER_PAGE) { ... }
setTimeout(cleanup, MILLISECONDS_PER_DAY);
```

### Use explanatory variables
```typescript
// ❌ Bad
const cats = await this.catRepository.find({
  where: { ownerId: req.user.id, deletedAt: IsNull() },
});

// ✅ Good
const userId = req.user.id;
const isNotDeleted = { deletedAt: IsNull() };
const cats = await this.catRepository.find({
  where: { ownerId: userId, ...isNotDeleted },
});
```

### Use default parameters
```typescript
// ❌ Bad
async findAll(page?: number, limit?: number) {
  const actualPage = page || 1;
  const actualLimit = limit || 20;
}

// ✅ Good
async findAll(page = 1, limit = 20) {
  // Use directly
}
```

---

## Functions

### Functions should do ONE thing
```typescript
// ❌ Bad — doing too much
async createCat(dto: CreateCatDto, userId: string) {
  const user = await this.userRepository.findOneBy({ id: userId });
  if (!user) throw new NotFoundException('User not found');
  
  const existingCat = await this.catRepository.findOne({ where: { name: dto.name, ownerId: userId } });
  if (existingCat) throw new ConflictException('Cat already exists');
  
  const cat = this.catRepository.create({ ...dto, ownerId: userId });
  await this.catRepository.save(cat);
  
  await this.emailService.sendCatCreatedEmail(user.email, cat.name);
  return CatResponseDto.fromEntity(cat);
}

// ✅ Good — single responsibility
async createCat(dto: CreateCatDto, userId: string) {
  await this.validateUserExists(userId);
  await this.validateCatNameUnique(dto.name, userId);
  
  const cat = await this.saveCat(dto, userId);
  return CatResponseDto.fromEntity(cat);
}

private async validateUserExists(userId: string): Promise<void> {
  const user = await this.userRepository.findOneBy({ id: userId });
  if (!user) throw new NotFoundException('User not found');
}
```

### Use DTOs for multiple parameters
```typescript
// ❌ Bad
async searchCats(name: string, breed: string, minAge: number, maxAge: number, ownerId: string) {}

// ✅ Good — use DTO
async searchCats(query: FindAllCatsDto) {}
```

### Encapsulate conditionals
```typescript
// ❌ Bad
if (cat.deletedAt === null && cat.isActive && cat.ownerId === userId) {
  // ...
}

// ✅ Good
if (this.canUserAccessCat(cat, userId)) {
  // ...
}

private canUserAccessCat(cat: Cat, userId: string): boolean {
  return cat.deletedAt === null && cat.isActive && cat.ownerId === userId;
}
```

### Avoid negative conditionals
```typescript
// ❌ Bad
if (!isNotFound) {}
if (!cat.isInactive) {}

// ✅ Good
if (isFound) {}
if (cat.isActive) {}
```

---

## Classes — NestJS Patterns

### Single Responsibility
```typescript
// ❌ Bad — Controller doing too much
@Controller('cats')
export class CatController {
  async create(@Body() dto: CreateCatDto) {
    // Validation logic here
    // Database logic here
    // Email notification here
  }
}

// ✅ Good — Layered architecture
@Controller('cats')
export class CatController {
  constructor(private readonly catService: CatService) {}

  async create(@Body() dto: CreateCatDto) {
    return this.catService.create(dto);  // Delegate to service
  }
}
```

### Dependency Injection
```typescript
// ✅ NestJS DI pattern
@Injectable()
export class CatService {
  constructor(
    private readonly catRepository: CatRepository,
    private readonly appLogger: AppLogger,
  ) {}
}
```

---

## SOLID in NestJS

### S — Single Responsibility
| Layer | Responsibility |
|-------|---------------|
| Controller | HTTP handling, validation, routing |
| Service | Business logic |
| Repository | Data access |
| Entity | Data structure |

### O — Open/Closed
```typescript
// ✅ Extend behavior via decorators, not modification
@Injectable()
export class CatService {
  @Transactional()  // Add behavior without modifying method
  async create(dto: CreateCatDto) {}
}
```

### D — Dependency Inversion
```typescript
// ✅ Depend on abstractions (interfaces)
@Injectable()
export class CatService {
  constructor(
    private readonly catRepository: CatRepository,  // Abstraction
  ) {}
}

// Repository can be swapped for testing
{ provide: CatRepository, useClass: MockCatRepository }
```

---

## Async/Await

### Always use async/await
```typescript
// ❌ Bad — Promise chains
findCat(id: string) {
  return this.catRepository.findOneBy({ id })
    .then(cat => {
      if (!cat) throw new NotFoundException();
      return cat;
    })
    .catch(error => {
      this.logger.error(error);
      throw error;
    });
}

// ✅ Good — async/await
async findCat(id: string): Promise<Cat> {
  const cat = await this.catRepository.findOneBy({ id });
  if (!cat) {
    throw new NotFoundException(`Cat ${id} not found`);
  }
  return cat;
}
```

### Handle errors properly
```typescript
// ✅ Service layer error handling
async findById(id: string): Promise<CatResponseDto> {
  const cat = await this.catRepository.findOneBy({ id });
  
  if (!cat) {
    throw new NotFoundException(`Cat with ID ${id} not found`);
  }
  
  return CatResponseDto.fromEntity(cat);
}
```

---

## Comments

### Only comment WHY, not WHAT
```typescript
// ❌ Bad — obvious comment
// Find cat by id
const cat = await this.catRepository.findOneBy({ id });

// ✅ Good — explains why
// We check deletedAt instead of using soft-delete because
// we need to include soft-deleted cats for admin queries
const cat = await this.catRepository.findOne({
  where: { id, deletedAt: IsNull() },
});
```

### No commented-out code
```typescript
// ❌ Bad
// const oldMethod = async () => { ... }
async newMethod() {}

// ✅ Good — delete it, use git history
async newMethod() {}
```

---

## Error Handling

### Use NestJS exceptions
```typescript
// ✅ Use appropriate HttpException subclasses
throw new NotFoundException('Cat not found');
throw new BadRequestException('Invalid cat name');
throw new ConflictException('Cat already exists');
throw new ForbiddenException('Not allowed to access this cat');
throw new UnauthorizedException('Invalid token');
```

### Log with context
```typescript
// ✅ Include relevant context
this.logger.error('Failed to create cat', error, {
  userId,
  catName: dto.name,
});
```

---

## Remove Dead Code

```typescript
// ❌ Bad — unused imports, methods, variables
import { UnusedService } from './unused.service';

private unusedMethod() {}

const unusedVariable = 'test';

// ✅ Good — delete immediately
// Use ESLint no-unused-vars to catch these
```
