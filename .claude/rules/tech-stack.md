# Technology Stack — NestJS Backend

> This rule defines the **approved tech stack** for this NestJS backend project.

---

## 🗂️ Quick Reference — Current Stack

| Layer | Technology | Status |
|-------|------------|--------|
| **Framework** | NestJS 10+ | ✅ Installed |
| **Language** | TypeScript (strict mode) | ✅ Installed |
| **Database** | PostgreSQL + TypeORM | ✅ Installed |
| **Validation** | class-validator + class-transformer | ✅ Installed |
| **Auth** | @ikameglobal/slteam-sdk | ✅ Installed |
| **Logging** | nestjs-pino (Pino) | ✅ Installed |
| **Request Context** | nestjs-cls | ✅ Installed |
| **API Docs** | @nestjs/swagger | ✅ Installed |
| **Testing** | Jest + supertest | ✅ Installed |

### Avoid These
| Technology | Reason |
|------------|--------|
| Express raw | Use NestJS patterns |
| Plain JavaScript | Use TypeScript |
| MySQL, MongoDB | Use PostgreSQL |
| Prisma, Sequelize | Use TypeORM |
| Zod, Joi | Use class-validator |
| Winston, console.log | Use nestjs-pino |

---

## 🏗️ NestJS Core Concepts

### Module-based Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                        AppModule                            │
├─────────────────────────────────────────────────────────────┤
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐         │
│  │ CoreModule  │  │ConfigModule │  │FeatureModule│         │
│  │  (global)   │  │  (global)   │  │   (lazy)    │         │
│  └─────────────┘  └─────────────┘  └─────────────┘         │
└─────────────────────────────────────────────────────────────┘
```

### Request Lifecycle

```
Request
  → Middleware (Helmet, Pino HTTP, VersionHeader)
  → Guards (AuthGuard, RolesGuard)
  → Interceptors (Transform, Timeout)
  → Pipes (ValidationPipe)
  → Controller
  → Service
  → Repository
  → Database
  → Interceptors (Transform response)
  → ExceptionFilter (if error)
Response
```

---

## 🗄️ Database — PostgreSQL + TypeORM

### Why PostgreSQL
- ACID compliant, battle-tested
- Excellent JSON support (`jsonb`)
- Full-text search built-in
- Best TypeORM support

### TypeORM Setup
```typescript
// src/database/data-source.ts
import { DataSource } from 'typeorm';

export const AppDataSource = new DataSource({
  type: 'postgres',
  host: process.env.DATABASE_HOST,
  port: +process.env.DATABASE_PORT,
  username: process.env.DATABASE_USERNAME,
  password: process.env.DATABASE_PASSWORD,
  database: process.env.DATABASE_NAME,
  entities: ['dist/**/*.entity.js'],
  migrations: ['dist/database/migrations/*.js'],
  synchronize: false, // NEVER true in production
});
```

### Entity Pattern
```typescript
// src/modules/user/entities/user.entity.ts
@Entity('users')
export class User extends EntityBase {
  @Column({ unique: true })
  email: string;

  @Column()
  name: string;

  @OneToMany(() => Order, (order) => order.user)
  orders: Order[];
}
```

### Migration Commands
```bash
# Generate migration from entity changes
yarn migration:generate src/database/migrations/AddUserRole

# Run pending migrations
yarn migration:run

# Revert last migration
yarn migration:revert
```

---

## ✅ Validation — class-validator

### DTO Pattern
```typescript
// src/modules/user/dto/inputs/create-user.input.ts
import { IsEmail, IsString, MinLength, MaxLength } from 'class-validator';

export class CreateUserInput {
  @IsEmail()
  @MaxLength(255)
  email: string;

  @IsString()
  @MinLength(2)
  @MaxLength(100)
  name: string;
}
```

### Global ValidationPipe
```typescript
// main.ts
app.useGlobalPipes(
  new ValidationPipe({
    whitelist: true,           // Strip unknown properties
    forbidNonWhitelisted: true, // Throw on unknown properties
    transform: true,           // Auto-transform to DTO class
  }),
);
```

---

## 🔐 Authentication — @ikameglobal/slteam-sdk

### Setup
```typescript
// app.module.ts
import { AuthModule } from '@ikameglobal/slteam-sdk';

@Module({
  imports: [
    AuthModule.register({
      projectId: process.env.AUTH_SLTEAM_PROJECT_ID,
      issuerId: process.env.AUTH_SLTEAM_ISSUER_ID,
      androidBundleId: process.env.AUTH_SLTEAM_ANDROID_BUNDLE_ID,
      iosBundleId: process.env.AUTH_SLTEAM_IOS_BUNDLE_ID,
      mode: process.env.AUTH_SLTEAM_MODE,
    }),
  ],
})
export class AppModule {}
```

### Usage
```typescript
// Skip auth for public routes
@Public()
@Get('health')
healthCheck() {}

// Get current user
@Get('profile')
getProfile(@CurrentUser() user: IUserInfo) {}

// Require specific roles
@Roles(EAppRoles.ADMIN)
@UseGuards(RolesGuard)
@Delete(':id')
delete(@Param('id') id: string) {}
```

---

## 📝 Logging — nestjs-pino

### Setup
```typescript
// LoggerModule is @Global()
// Inject AppLogger anywhere
@Injectable()
export class UserService {
  private logger = this.appLogger.forContext(UserService.name);

  constructor(private appLogger: AppLogger) {}

  async create(data: CreateUserInput) {
    this.logger.log('Creating user', { email: data.email });
    // ...
  }
}
```

### Log Levels
| Level | Usage |
|-------|-------|
| `trace` | Very verbose debugging |
| `debug` | Development debugging |
| `info` | Normal operations |
| `warn` | Unexpected but recoverable |
| `error` | Failures requiring attention |
| `fatal` | System-critical failures |

---

## 📊 API Documentation — Swagger

### Decorators
```typescript
@ApiTags('users')
@Controller('users')
export class UserController {
  @CustomApiSuccessResponse({
    dataModel: UserOutput,
    summary: 'Get user by ID',
  })
  @Get(':id')
  findOne(@Param('id') id: string) {}

  @CustomApiPaginationResponse({
    dataModel: UserOutput,
    summary: 'List all users',
  })
  @Get()
  findAll(@Query() query: FindUsersInput) {}
}
```

### Access
- Development only: `http://localhost:3000/api/v1/docs`
- Controlled by `NODE_ENV=development`

---

## 🧪 Testing — Jest

### Unit Tests
```typescript
// src/modules/user/services/user.service.spec.ts
describe('UserService', () => {
  let service: UserService;
  let repository: MockType<UserRepository>;

  beforeEach(async () => {
    const module = await Test.createTestingModule({
      providers: [
        UserService,
        { provide: UserRepository, useFactory: mockRepository },
      ],
    }).compile();

    service = module.get(UserService);
    repository = module.get(UserRepository);
  });

  it('should find user by id', async () => {
    const user = { id: '1', email: 'test@test.com' };
    repository.findOne.mockResolvedValue(user);

    expect(await service.findById('1')).toEqual(user);
  });
});
```

### E2E Tests
```typescript
// test/users.e2e-spec.ts
describe('UsersController (e2e)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    const moduleFixture = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();
  });

  it('/users (GET)', () => {
    return request(app.getHttpServer())
      .get('/users')
      .expect(200);
  });
});
```

### Commands
```bash
yarn test              # Unit tests
yarn test:e2e          # E2E tests
yarn test:cov          # Coverage report
yarn test:watch        # Watch mode
```

---

## 📄 Documentation Standards

### Every endpoint MUST have:
- `@ApiTags()` on controller
- `@CustomApiSuccessResponse()` or `@CustomApiPaginationResponse()`
- Input DTO with `@ApiProperty()` decorators
- Output DTO with `@ApiProperty()` decorators

### Every service MUST have:
- JSDoc on public methods
- Structured logging for important operations

---

## ✅ Technology Decision Process

When **proposing a new dependency**, evaluate:

| Criterion | Questions |
|-----------|-----------|
| **Necessity** | Does NestJS or approved stack already solve this? |
| **Maintenance** | Stars > 1k? Last commit < 6 months? |
| **TypeScript** | Native TS types? |
| **NestJS Integration** | Has NestJS module? |
| **License** | MIT/Apache? (No GPL) |
| **Security** | `npm audit` — zero high/critical? |

### Decision Template
```markdown
## Technology Decision: [Library Name]

**Problem**: What problem does this solve?
**Alternative evaluated**: What from approved stack was considered?
**Why chosen**: Specific reason this is better
**NestJS integration**: How does it integrate?
**Risk**: Known downsides
**Decision**: ✅ Adopt / ❌ Reject
```
