# Code Style — NestJS & TypeScript

## General Principles
- **Clarity over cleverness** — Write code that is easy to read
- **Consistency** — Follow existing patterns in the codebase
- **Type safety** — Leverage TypeScript's type system

---

## Formatting

| Rule | Value |
|------|-------|
| Indentation | 2 spaces |
| Max line length | 100 characters |
| Quotes | Single quotes `'` |
| Semicolons | Always |
| Trailing commas | Yes (multi-line) |

Enforced by ESLint + Prettier (run `yarn lint` and `yarn format`).

---

## Naming Conventions

### Classes & Interfaces
```typescript
// PascalCase
class CatService {}
class CatController {}
class CatRepository {}

// DTOs
class CreateCatDto {}
class UpdateCatDto {}
class CatResponseDto {}

// Interfaces (optional I prefix)
interface IUserInfo {}
interface CatRepository {}
```

### Variables & Functions
```typescript
// camelCase
const catService = new CatService();
const currentUser = req.user;

function findCatById(id: string) {}
async function createCat(dto: CreateCatDto) {}
```

### Constants
```typescript
// UPPER_SNAKE_CASE
const MAX_PAGE_SIZE = 100;
const DEFAULT_LIMIT = 20;
const CAT_NOT_FOUND = (id: string) => `Cat with ID ${id} not found`;
```

### Enums
```typescript
// PascalCase name, UPPER_SNAKE_CASE or PascalCase values
enum EAppRoles {
  ADMIN = 'admin',
  USER = 'user',
}

enum EOrderBy {
  ASC = 'ASC',
  DESC = 'DESC',
}
```

### Files
```typescript
// kebab-case with type suffix
cat.module.ts
cat.controller.ts
cat.service.ts
cat.service.spec.ts
cat.repository.ts
cat.entity.ts

// DTOs
create-cat.dto.ts
update-cat.dto.ts
find-all-cats.dto.ts
cat.response.dto.ts
```

---

## NestJS Patterns

### Module Structure
```typescript
// cat.module.ts
@Module({
  imports: [TypeOrmModule.forFeature([Cat])],
  controllers: [CatController],
  providers: [CatService, CatRepository],
  exports: [CatService],
})
export class CatModule {}
```

### Controller
```typescript
@ApiTags('cats')
@ApiBearerAuth()
@Controller('v1/cats')
@UseGuards(AuthGuard)
export class CatController {
  constructor(private readonly catService: CatService) {}

  @Post()
  @CustomApiSuccessResponse({ dataModel: CatResponseDto, status: HttpStatus.CREATED })
  create(@Body() dto: CreateCatDto): Promise<CatResponseDto> {
    return this.catService.create(dto);
  }

  @Get(':id')
  @CustomApiSuccessResponse({ dataModel: CatResponseDto })
  findOne(@Param('id', ParseUUIDPipe) id: string): Promise<CatResponseDto> {
    return this.catService.findById(id);
  }
}
```

### Service
```typescript
@Injectable()
export class CatService {
  private logger = this.appLogger.forContext(CatService.name);

  constructor(
    private readonly catRepository: CatRepository,
    private readonly appLogger: AppLogger,
  ) {}

  async findById(id: string): Promise<CatResponseDto> {
    const cat = await this.catRepository.findOneBy({ id });
    if (!cat) {
      throw new NotFoundException(`Cat with ID ${id} not found`);
    }
    return CatResponseDto.fromEntity(cat);
  }
}
```

### Repository
```typescript
@Injectable()
export class CatRepository extends RepositoryBase<Cat> {
  constructor(@InjectRepository(Cat) repo: Repository<Cat>) {
    super(repo.target, repo.manager, repo.queryRunner);
  }

  async findByName(name: string): Promise<Cat | null> {
    return this.findOne({ where: { name } });
  }
}
```

### Entity
```typescript
@Entity('cats')
export class Cat extends EntityBase {
  @Column({ length: 100 })
  name: string;

  @Column({ type: 'int' })
  age: number;

  @Column({ length: 50 })
  breed: string;

  @Index()
  @Column({ name: 'owner_id', nullable: true })
  ownerId: string | null;
}
```

### Input DTO
```typescript
export class CreateCatDto {
  @ApiProperty({ example: 'Tom' })
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  name: string;

  @ApiProperty({ example: 3 })
  @IsInt()
  @Min(0)
  age: number;

  @ApiProperty({ example: 'Persian' })
  @IsString()
  breed: string;
}
```

### Output DTO
```typescript
export class CatResponseDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  name: string;

  @ApiProperty()
  age: number;

  @ApiProperty()
  breed: string;

  static fromEntity(cat: Cat): CatResponseDto {
    const dto = new CatResponseDto();
    dto.id = cat.id;
    dto.name = cat.name;
    dto.age = cat.age;
    dto.breed = cat.breed;
    return dto;
  }

  static fromEntities(cats: Cat[]): CatResponseDto[] {
    return cats.map((cat) => this.fromEntity(cat));
  }
}
```

---

## Import Order

```typescript
// 1. Node built-ins (if any)
import * as path from 'path';

// 2. NestJS core
import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';

// 3. External packages
import { Repository } from 'typeorm';

// 4. Internal absolute paths (src/)
import { AppLogger } from 'src/core/logger/app-logger.service';
import { RepositoryBase } from 'src/common/base/repositories';

// 5. Relative paths (same module)
import { Cat } from '../entities/cat.entity';
import { CreateCatDto } from '../dto/inputs/create-cat.dto';
```

---

## TypeScript Best Practices

### Use explicit types for function returns
```typescript
// ✅ Good
async findById(id: string): Promise<CatResponseDto> {}

// ❌ Avoid implicit return types for public methods
async findById(id: string) {}
```

### Use strict null checks
```typescript
// ✅ Good
const cat = await this.catRepository.findOneBy({ id });
if (!cat) {
  throw new NotFoundException();
}
// cat is now Cat, not Cat | null

// ❌ Bad — ignoring null
const cat = await this.catRepository.findOneBy({ id });
return cat.name;  // Potential null error
```

### Prefer readonly for injected dependencies
```typescript
constructor(
  private readonly catRepository: CatRepository,
  private readonly appLogger: AppLogger,
) {}
```

---

## Comments

### Only comment WHY, not WHAT
```typescript
// ❌ Bad
// Loop through cats
for (const cat of cats) {}

// ✅ Good — explains business logic
// We filter inactive cats because the mobile app
// doesn't support displaying them yet
const activeCats = cats.filter((cat) => cat.isActive);
```

### No commented-out code
Delete it. Use git history if needed.
