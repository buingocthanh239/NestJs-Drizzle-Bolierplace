# Security Rules — NestJS

## 🚨 CRITICAL — Never Violate These

- **Never** hardcode secrets, API keys, passwords, or tokens in source code
- **Never** commit `.env` files to version control
- **Never** log sensitive data (passwords, tokens, PII)
- **Never** use `eval()` or `Function()` with user input
- **Always** validate and sanitize all user inputs

---

## Environment Variables

```typescript
// ✅ Always use environment variables for secrets
// Access via ConfigService
@Injectable()
export class MyService {
  constructor(private config: ConfigService<AllConfigType>) {}

  getDbHost() {
    return this.config.get('database.host', { infer: true });
  }
}

// ❌ Never hardcode secrets
const dbPassword = 'mypassword123';
```

---

## Input Validation — class-validator

All inputs must be validated using DTOs with `class-validator` decorators:

```typescript
// ✅ Validate all incoming data with class-validator
import { IsEmail, IsString, MinLength, MaxLength } from 'class-validator';

export class CreateUserInput {
  @IsEmail()
  @MaxLength(255)
  email: string;

  @IsString()
  @MinLength(8)
  @MaxLength(128)
  password: string;
}
```

Global ValidationPipe is configured in `main.ts`:

```typescript
app.useGlobalPipes(
  new ValidationPipe({
    whitelist: true,           // Strip unknown properties
    forbidNonWhitelisted: true, // Reject unknown properties
    transform: true,           // Auto-transform to DTO class
  }),
);
```

---

## Authentication — @ikameglobal/slteam-sdk

This project uses `@ikameglobal/slteam-sdk` for authentication:

```typescript
// AuthGuard is applied per-controller or per-route
@Controller('v1/cats')
@UseGuards(AuthGuard)
export class CatController {}

// Skip auth for public routes
@Public()
@Get('health')
healthCheck() {}

// Get current user from token
@Get('profile')
getProfile(@CurrentUser() user: IUserInfo) {
  return user;
}
```

---

## Authorization — Role-Based

```typescript
// ✅ Check permissions with @Roles decorator
@Roles(EAppRoles.ADMIN)
@UseGuards(RolesGuard)
@Delete(':id')
delete(@Param('id', ParseUUIDPipe) id: string) {}

// ✅ Verify resource ownership in service
async updateCat(id: string, data: UpdateCatInput, userId: string) {
  const cat = await this.catRepository.findOneBy({ id });
  
  if (!cat) {
    throw new NotFoundException('Cat not found');
  }
  
  if (cat.ownerId !== userId) {
    throw new ForbiddenException('Not authorized to update this cat');
  }
  
  return this.catRepository.save({ ...cat, ...data });
}
```

---

## HTTP Security Headers

Helmet is configured in `main.ts`:

```typescript
import helmet from 'helmet';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.use(helmet());
  // ...
}
```

CORS is configured via `corsConfig()` in `src/config/cors/cors.config.ts`.

---

## SQL Injection Prevention

- **Always** use TypeORM QueryBuilder with parameters
- **Never** concatenate user input into SQL strings

```typescript
// ✅ Parameterized query
const cats = await this.createQueryBuilder('cat')
  .where('cat.name ILIKE :search', { search: `%${query.search}%` })
  .getMany();

// ❌ SQL Injection vulnerable
const cats = await this.query(`SELECT * FROM cats WHERE name = '${name}'`);
```

---

## Sensitive Data in Logs

The logger automatically redacts sensitive fields (configured in `LoggerModule`):

- `authorization`
- `password`
- `token`
- `secret`

```typescript
// ✅ Safe - password will be redacted
this.logger.log('User login attempt', { email: user.email });

// ❌ Never explicitly log sensitive data
this.logger.log('Login', { password: user.password }); // Don't do this
```

---

## Dependency Security

```bash
# Regularly audit dependencies
yarn audit

# Check for outdated packages
yarn outdated
```

---

## Security Checklist

- [ ] All inputs validated via class-validator DTOs
- [ ] Queries parameterized (TypeORM QueryBuilder)
- [ ] AuthGuard on protected routes
- [ ] @Public() only on truly public endpoints
- [ ] No secrets in code — use environment variables
- [ ] Helmet middleware enabled
- [ ] CORS configured correctly
- [ ] No sensitive data in logs
- [ ] Dependencies audited
