# NestJS Patterns & Best Practices

## Module System

### Feature Module Template

```typescript
@Module({
  imports: [TypeOrmModule.forFeature([Entity])],
  controllers: [FeatureController],
  providers: [FeatureService, FeatureRepository],
  exports: [FeatureService], // Export if other modules need it
})
export class FeatureModule {}
```

### Global Modules

```typescript
@Global()
@Module({
  providers: [AppLogger],
  exports: [AppLogger],
})
export class LoggerModule {}
```

Use `@Global()` sparingly — only for truly cross-cutting concerns like logging, config, or request context.

---

## Dependency Injection

### Constructor Injection (Preferred)

```typescript
@Injectable()
export class UserService {
  constructor(
    private readonly userRepository: UserRepository,
    private readonly appLogger: AppLogger,
    private readonly configService: ConfigService,
  ) {}
}
```

### Custom Provider Tokens

```typescript
// Define token
export const CACHE_CLIENT = Symbol('CACHE_CLIENT');

// Provide
@Module({
  providers: [
    {
      provide: CACHE_CLIENT,
      useFactory: () => new Redis(process.env.REDIS_URL),
    },
  ],
  exports: [CACHE_CLIENT],
})
export class CacheModule {}

// Inject
@Injectable()
export class CacheService {
  constructor(@Inject(CACHE_CLIENT) private readonly redis: Redis) {}
}
```

### Async Configuration

```typescript
@Module({
  imports: [
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService<AllConfigType>) => ({
        type: 'postgres',
        host: config.get('database.host', { infer: true }),
        // ...
      }),
    }),
  ],
})
export class AppModule {}
```

---

## Controllers

### Route Parameter Validation

```typescript
@Controller('users')
export class UserController {
  // UUID validation
  @Get(':id')
  findOne(@Param('id', ParseUUIDPipe) id: string) {}

  // Integer validation
  @Get('page/:page')
  getPage(@Param('page', ParseIntPipe) page: number) {}

  // Optional query params
  @Get()
  findAll(
    @Query('page', new DefaultValuePipe(1), ParseIntPipe) page: number,
    @Query('limit', new DefaultValuePipe(20), ParseIntPipe) limit: number,
  ) {}
}
```

### Response Transformation

```typescript
@Controller('users')
export class UserController {
  @Get(':id')
  async findOne(@Param('id') id: string): Promise<UserOutput> {
    const user = await this.userService.findById(id);
    return UserOutput.fromEntity(user); // Transform entity to DTO
  }

  @Get()
  async findAll(@Query() query: FindUsersInput) {
    const result = await this.userService.findAll(query);
    return {
      ...result,
      items: UserOutput.fromEntities(result.items),
    };
  }
}
```

---

## Guards

### Implementing Custom Guards

```typescript
@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const requiredRoles = this.reflector.getAllAndOverride<EAppRoles[]>(
      ROLES_KEY,
      [context.getHandler(), context.getClass()],
    );

    if (!requiredRoles) {
      return true;
    }

    const { user } = context.switchToHttp().getRequest();
    return requiredRoles.some((role) => user.roles?.includes(role));
  }
}
```

### Guard Execution Order

```
Global Guards → Controller Guards → Route Guards
```

Guards are executed in order. If any guard returns `false` or throws, the request is denied.

---

## Interceptors

### Response Transform Interceptor

```typescript
@Injectable()
export class TransformInterceptor<T>
  implements NestInterceptor<T, SuccessResponse<T>>
{
  constructor(private readonly contextService: ContextService) {}

  intercept(
    context: ExecutionContext,
    next: CallHandler,
  ): Observable<SuccessResponse<T>> {
    return next.handle().pipe(
      map((data) => ({
        success: true,
        status_code: context.switchToHttp().getResponse().statusCode,
        request_id: this.contextService.getRequestId(),
        messages: ['ok'],
        data,
      })),
    );
  }
}
```

### Timeout Interceptor

```typescript
@Injectable()
export class TimeoutInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    return next.handle().pipe(
      timeout(30000), // 30 seconds
      catchError((err) => {
        if (err instanceof TimeoutError) {
          throw new RequestTimeoutException();
        }
        throw err;
      }),
    );
  }
}
```

### Interceptor Execution Order

```
Before: Global → Controller → Route (top to bottom)
After: Route → Controller → Global (bottom to top)
```

---

## Pipes

### Global Validation Pipe

```typescript
// main.ts
app.useGlobalPipes(
  new ValidationPipe({
    whitelist: true,           // Strip unknown properties
    forbidNonWhitelisted: true, // Throw on unknown properties
    transform: true,           // Auto-transform types
    transformOptions: {
      enableImplicitConversion: true,
    },
  }),
);
```

### Custom Validation Pipe

```typescript
@Injectable()
export class ParseDatePipe implements PipeTransform<string, Date> {
  transform(value: string): Date {
    const date = new Date(value);
    if (isNaN(date.getTime())) {
      throw new BadRequestException('Invalid date format');
    }
    return date;
  }
}

// Usage
@Get()
findByDate(@Query('date', ParseDatePipe) date: Date) {}
```

---

## Exception Filters

### Global Exception Filter

```typescript
@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  constructor(
    private readonly logger: AppLogger,
    private readonly contextService: ContextService,
  ) {}

  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    let status = 500;
    let messages = ['Internal server error'];

    if (exception instanceof HttpException) {
      status = exception.getStatus();
      messages = this.extractMessages(exception.getResponse());
    }

    this.logger.error('Unhandled exception', exception as Error, {
      path: request.url,
      method: request.method,
    });

    response.status(status).json({
      success: false,
      status_code: status,
      request_id: this.contextService.getRequestId(),
      messages,
      path: request.url,
    });
  }
}
```

---

## Middleware

### Implementing Middleware

```typescript
@Injectable()
export class VersionHeaderMiddleware implements NestMiddleware {
  use(req: Request, res: Response, next: NextFunction) {
    res.setHeader('X-App-Version', process.env.npm_package_version || '0.0.0');
    next();
  }
}
```

### Applying Middleware

```typescript
// app.module.ts
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer
      .apply(VersionHeaderMiddleware)
      .forRoutes('*');

    consumer
      .apply(AuthMiddleware)
      .exclude(
        { path: 'health', method: RequestMethod.GET },
        { path: 'version', method: RequestMethod.GET },
      )
      .forRoutes('*');
  }
}
```

---

## Custom Decorators

### Parameter Decorator

```typescript
// current-user.decorator.ts
export const CurrentUser = createParamDecorator(
  (data: keyof IUserInfo | undefined, ctx: ExecutionContext) => {
    const request = ctx.switchToHttp().getRequest();
    const user = request.user;

    return data ? user?.[data] : user;
  },
);

// Usage
@Get('profile')
getProfile(@CurrentUser() user: IUserInfo) {}

@Get('my-orders')
getMyOrders(@CurrentUser('id') userId: string) {}
```

### Method Decorator

```typescript
// roles.decorator.ts
export const ROLES_KEY = 'roles';
export const Roles = (...roles: EAppRoles[]) =>
  SetMetadata(ROLES_KEY, roles);

// Usage
@Roles(EAppRoles.ADMIN)
@UseGuards(RolesGuard)
@Delete(':id')
delete(@Param('id') id: string) {}
```

### Composed Decorator

```typescript
// admin.decorator.ts
export function Admin() {
  return applyDecorators(
    Roles(EAppRoles.ADMIN),
    UseGuards(RolesGuard),
    ApiBearerAuth(),
    ApiUnauthorizedResponse({ description: 'Unauthorized' }),
    ApiForbiddenResponse({ description: 'Forbidden' }),
  );
}

// Usage - single decorator does everything
@Admin()
@Delete(':id')
delete(@Param('id') id: string) {}
```

---

## Configuration

### Typed Configuration

```typescript
// config/database/database.config.ts
export default registerAs('database', () => ({
  host: process.env.DATABASE_HOST || 'localhost',
  port: parseInt(process.env.DATABASE_PORT, 10) || 5432,
  username: process.env.DATABASE_USERNAME,
  password: process.env.DATABASE_PASSWORD,
  name: process.env.DATABASE_NAME,
}));

// config/config.type.ts
export type AllConfigType = {
  app: AppConfigType;
  database: DatabaseConfigType;
};

// Usage
@Injectable()
export class DatabaseService {
  constructor(private config: ConfigService<AllConfigType>) {}

  getHost() {
    return this.config.get('database.host', { infer: true });
  }
}
```

### Configuration Validation

```typescript
// config/database/database.config.ts
class EnvironmentVariablesValidator {
  @IsString()
  DATABASE_HOST: string;

  @IsNumber()
  DATABASE_PORT: number;

  @IsString()
  DATABASE_USERNAME: string;

  @IsString()
  DATABASE_PASSWORD: string;
}

export function validateConfig(config: Record<string, unknown>) {
  const validatedConfig = plainToInstance(EnvironmentVariablesValidator, config, {
    enableImplicitConversion: true,
  });

  const errors = validateSync(validatedConfig, { skipMissingProperties: false });

  if (errors.length > 0) {
    throw new Error(errors.toString());
  }

  return validatedConfig;
}
```

---

## Request Lifecycle Summary

```
Incoming Request
       ↓
   Middleware
       ↓
     Guards
       ↓
  Interceptors (before)
       ↓
     Pipes
       ↓
   Controller
       ↓
    Service
       ↓
  Repository
       ↓
   Database
       ↓
  Interceptors (after)
       ↓
Exception Filters (if error)
       ↓
   Response
```

---

## Anti-Patterns to Avoid

### ❌ Business Logic in Controllers

```typescript
// ❌ Bad
@Controller('orders')
export class OrderController {
  @Post()
  async create(@Body() dto: CreateOrderDto) {
    const total = dto.items.reduce((sum, item) => sum + item.price, 0);
    if (total < 10) throw new BadRequestException('Minimum order $10');
    // ... more logic
  }
}

// ✅ Good
@Controller('orders')
export class OrderController {
  @Post()
  async create(@Body() dto: CreateOrderDto) {
    return this.orderService.create(dto);
  }
}
```

### ❌ Circular Dependencies

```typescript
// ❌ Bad - UserService depends on OrderService and vice versa
// Solution: Use forwardRef or restructure

// ✅ Good - Extract shared logic to a third service
@Module({
  providers: [UserService, OrderService, UserOrderService],
})
export class UserModule {}
```

### ❌ Not Using DTOs

```typescript
// ❌ Bad
@Post()
create(@Body() data: any) {}

// ✅ Good
@Post()
create(@Body() data: CreateUserDto) {}
```
