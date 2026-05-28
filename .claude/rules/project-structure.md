# Project Structure — NestJS

## Standard Folder Layout

```
project-root/
├── .claude/                    # AI Agent configuration
│   ├── agents/                 # Sub-agent definitions
│   ├── commands/               # Slash command workflows
│   ├── rules/                  # Mandatory rules
│   ├── skills/                 # Specialized skills
│   ├── references/             # Quick reference checklists
│   └── CLAUDE.md               # Main AI instructions
│
├── src/
│   ├── app.module.ts           # Root module
│   ├── main.ts                 # Application entry point
│   │
│   ├── common/                 # Shared utilities
│   │   ├── base/               # Base classes
│   │   │   ├── base.entity.ts      # EntityBase (UUID, timestamps)
│   │   │   ├── repositories.ts     # RepositoryBase
│   │   │   └── response.ts         # Response DTOs
│   │   ├── constants/          # App constants
│   │   ├── enums/              # Shared enums
│   │   ├── errors/             # Custom error classes
│   │   ├── interfaces/         # Shared interfaces
│   │   └── utils/              # Utility functions
│   │
│   ├── config/                 # Configuration
│   │   ├── app/                # App config (port, env)
│   │   ├── database/           # Database config
│   │   ├── cors/               # CORS config
│   │   ├── slteam-sdk/         # Auth SDK config
│   │   ├── api-docs/           # Swagger config
│   │   └── config.type.ts      # AllConfigType
│   │
│   ├── core/                   # Core infrastructure
│   │   ├── context/            # Request context (nestjs-cls)
│   │   │   ├── context.module.ts
│   │   │   └── context.service.ts
│   │   ├── decorators/         # Custom decorators
│   │   │   ├── current-user.decorator.ts
│   │   │   ├── role.decorators.ts
│   │   │   └── public.decorator.ts
│   │   ├── docs/               # Swagger decorators
│   │   │   └── decorators/
│   │   ├── filters/            # Exception filters
│   │   │   └── http-exception.filter.ts
│   │   ├── guards/             # Auth guards
│   │   │   ├── roles.guard.ts
│   │   │   └── public.guard.ts
│   │   ├── interceptors/       # Interceptors
│   │   │   ├── transform.interceptor.ts
│   │   │   └── timeout.interceptor.ts
│   │   ├── logger/             # Pino logger
│   │   │   ├── logger.module.ts
│   │   │   └── app-logger.service.ts
│   │   ├── middlewares/        # Custom middlewares
│   │   │   └── version-header.middleware.ts
│   │   └── pipes/              # Custom pipes
│   │
│   ├── database/               # Database setup
│   │   ├── migrations/         # TypeORM migrations
│   │   └── data-source.ts      # TypeORM CLI data source
│   │
│   └── modules/                # Feature modules
│       ├── health-check/       # Health check module
│       ├── version/            # Version module
│       └── {feature}/          # Feature module template
│           ├── {feature}.module.ts
│           ├── controllers/
│           │   └── {feature}.controller.ts
│           ├── services/
│           │   ├── {feature}.service.ts
│           │   └── {feature}.service.spec.ts
│           ├── repositories/
│           │   └── {feature}.repository.ts
│           ├── entities/
│           │   └── {feature}.entity.ts
│           └── dto/
│               ├── inputs/     # Request DTOs
│               │   ├── create-{feature}.input.ts
│               │   ├── update-{feature}.input.ts
│               │   └── find-{feature}.input.ts
│               └── outputs/    # Response DTOs
│                   └── {feature}.output.ts
│
├── test/                       # E2E tests
│   ├── jest-e2e.json
│   └── app.e2e-spec.ts
│
├── .env.example                # Environment template
├── .env.development            # Development environment
├── nest-cli.json               # NestJS CLI config
├── tsconfig.json               # TypeScript config
├── package.json
├── CLAUDE.md                   # Root AI instructions
└── README.md
```

---

## Module Pattern

### Feature Module Template

```typescript
// src/modules/cat/cat.module.ts
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Cat } from './entities/cat.entity';
import { CatController } from './controllers/cat.controller';
import { CatService } from './services/cat.service';
import { CatRepository } from './repositories/cat.repository';

@Module({
  imports: [TypeOrmModule.forFeature([Cat])],
  controllers: [CatController],
  providers: [CatService, CatRepository],
  exports: [CatService],
})
export class CatModule {}
```

### Register in AppModule

```typescript
// src/app.module.ts
@Module({
  imports: [
    // Core modules
    ConfigModule.forRoot({ ... }),
    TypeOrmModule.forRootAsync({ ... }),
    LoggerModule,
    ContextModule,
    AuthModule.register({ ... }),
    
    // Feature modules
    HealthCheckModule,
    VersionModule,
    CatModule,
  ],
})
export class AppModule {}
```

---

## Layered Architecture

```
Request
  ↓
┌─────────────────────────────────────────────────────────────┐
│  Middleware (Helmet, Pino HTTP, VersionHeader)              │
└─────────────────────────────────────────────────────────────┘
  ↓
┌─────────────────────────────────────────────────────────────┐
│  Guards (AuthGuard, RolesGuard)                             │
└─────────────────────────────────────────────────────────────┘
  ↓
┌─────────────────────────────────────────────────────────────┐
│  Interceptors (Transform, Timeout)                          │
└─────────────────────────────────────────────────────────────┘
  ↓
┌─────────────────────────────────────────────────────────────┐
│  Pipes (ValidationPipe)                                     │
└─────────────────────────────────────────────────────────────┘
  ↓
┌─────────────────────────────────────────────────────────────┐
│  Controller                                                  │
│  - Route handling                                           │
│  - Request/Response transformation                          │
│  - Swagger documentation                                    │
└─────────────────────────────────────────────────────────────┘
  ↓
┌─────────────────────────────────────────────────────────────┐
│  Service                                                     │
│  - Business logic                                           │
│  - Orchestration                                            │
│  - Validation rules                                         │
└─────────────────────────────────────────────────────────────┘
  ↓
┌─────────────────────────────────────────────────────────────┐
│  Repository                                                  │
│  - Data access                                              │
│  - Query building                                           │
│  - Pagination                                               │
└─────────────────────────────────────────────────────────────┘
  ↓
┌─────────────────────────────────────────────────────────────┐
│  Entity                                                      │
│  - Database schema                                          │
│  - Relations                                                │
└─────────────────────────────────────────────────────────────┘
```

### Layer Responsibilities

| Layer | Folder | Responsibility |
|-------|--------|---------------|
| **Controller** | `controllers/` | HTTP handling, route definitions, Swagger docs |
| **Service** | `services/` | Business logic, validation, orchestration |
| **Repository** | `repositories/` | Data access, queries, pagination |
| **Entity** | `entities/` | Database schema, TypeORM decorators |
| **DTO** | `dto/` | Input validation, output transformation |

---

## File Naming Conventions

| Type | Pattern | Example |
|------|---------|---------|
| Module | `{feature}.module.ts` | `cat.module.ts` |
| Controller | `{feature}.controller.ts` | `cat.controller.ts` |
| Service | `{feature}.service.ts` | `cat.service.ts` |
| Repository | `{feature}.repository.ts` | `cat.repository.ts` |
| Entity | `{feature}.entity.ts` | `cat.entity.ts` |
| Input DTO | `{action}-{feature}.input.ts` | `create-cat.input.ts` |
| Output DTO | `{feature}.output.ts` | `cat.output.ts` |
| Test | `{feature}.{type}.spec.ts` | `cat.service.spec.ts` |
| Migration | `{timestamp}-{description}.ts` | `1234567890-create-cats.ts` |

---

## Import Rules

### Correct Dependency Direction

```typescript
// ✅ Controller → Service → Repository
// Controller can import:
import { CatService } from '../services/cat.service';

// Service can import:
import { CatRepository } from '../repositories/cat.repository';
import { AppLogger } from '@/core/logger/app-logger.service';

// Repository can import:
import { Cat } from '../entities/cat.entity';

// ❌ Never import backwards
// Repository should NEVER import from Service
// Service should NEVER import from Controller
```

### Path Aliases

```typescript
// tsconfig.json paths
{
  "paths": {
    "@/*": ["src/*"],
    "@common/*": ["src/common/*"],
    "@config/*": ["src/config/*"],
    "@core/*": ["src/core/*"],
    "@modules/*": ["src/modules/*"]
  }
}

// Usage
import { EntityBase } from '@common/base/base.entity';
import { AppLogger } from '@core/logger/app-logger.service';
```

---

## Creating a New Feature Module

### Step 1: Create folder structure
```bash
mkdir -p src/modules/product/{controllers,services,repositories,entities,dto/{inputs,outputs}}
```

### Step 2: Create entity
```typescript
// src/modules/product/entities/product.entity.ts
@Entity('products')
export class Product extends EntityBase {
  @Column()
  name: string;
  
  @Column({ type: 'decimal', precision: 10, scale: 2 })
  price: number;
}
```

### Step 3: Create repository
```typescript
// src/modules/product/repositories/product.repository.ts
@Injectable()
export class ProductRepository extends RepositoryBase<Product> {
  constructor(@InjectRepository(Product) repo: Repository<Product>) {
    super(repo.target, repo.manager, repo.queryRunner);
  }
}
```

### Step 4: Create service
```typescript
// src/modules/product/services/product.service.ts
@Injectable()
export class ProductService {
  constructor(
    private readonly productRepository: ProductRepository,
    private readonly appLogger: AppLogger,
  ) {}
}
```

### Step 5: Create controller
```typescript
// src/modules/product/controllers/product.controller.ts
@ApiTags('products')
@Controller('products')
export class ProductController {
  constructor(private readonly productService: ProductService) {}
}
```

### Step 6: Create module
```typescript
// src/modules/product/product.module.ts
@Module({
  imports: [TypeOrmModule.forFeature([Product])],
  controllers: [ProductController],
  providers: [ProductService, ProductRepository],
  exports: [ProductService],
})
export class ProductModule {}
```

### Step 7: Register in AppModule
```typescript
// src/app.module.ts
@Module({
  imports: [..., ProductModule],
})
export class AppModule {}
```

### Step 8: Generate migration
```bash
yarn migration:generate src/database/migrations/CreateProductsTable
```

---

## Global vs Feature Scope

### Global Modules (in `core/`)
- `LoggerModule` — Available everywhere
- `ContextModule` — Request context
- `ConfigModule` — Configuration

### Feature Modules (in `modules/`)
- Self-contained business features
- Must be imported explicitly in AppModule
- Can export services for use by other modules
