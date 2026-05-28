# Error Handling — NestJS

## Core Principles
- **Never swallow errors silently** — always log or rethrow
- Use NestJS `HttpException` hierarchy
- Return consistent error responses via `HttpExceptionFilter`
- Distinguish between operational errors (expected) and programmer errors (bugs)

---

## Response Format

All errors follow the same envelope as success responses:

```typescript
// src/common/base/response.ts
export class ErrorResponse {
  success: false;
  status_code: number;
  request_id: string;
  messages: string[];
  path: string;
}
```

Example response:
```json
{
  "success": false,
  "status_code": 404,
  "request_id": "abc-123-def",
  "messages": ["User not found"],
  "path": "/api/v1/users/999"
}
```

---

## Throwing Exceptions

### Use Built-in HttpException Classes

```typescript
import {
  NotFoundException,
  BadRequestException,
  UnauthorizedException,
  ForbiddenException,
  ConflictException,
  UnprocessableEntityException,
  InternalServerErrorException,
} from '@nestjs/common';

// ✅ 404 — Resource not found
if (!user) {
  throw new NotFoundException('User not found');
}

// ✅ 400 — Bad request
if (!isValidUUID(id)) {
  throw new BadRequestException('Invalid user ID format');
}

// ✅ 401 — Not authenticated
if (!token) {
  throw new UnauthorizedException('Authentication required');
}

// ✅ 403 — Not authorized
if (user.role !== 'admin') {
  throw new ForbiddenException('Admin access required');
}

// ✅ 409 — Conflict
const existing = await this.userRepo.findByEmail(email);
if (existing) {
  throw new ConflictException('Email already in use');
}

// ✅ 422 — Validation failed (beyond DTO validation)
if (order.total < 0) {
  throw new UnprocessableEntityException('Order total cannot be negative');
}
```

### With Multiple Messages

```typescript
throw new BadRequestException(['Email is required', 'Password is too short']);
```

---

## HttpExceptionFilter

The global filter catches all `HttpException` and TypeORM errors:

```typescript
// src/core/filters/http-exception.filter.ts
@Catch(HttpException)
export class HttpExceptionFilter implements ExceptionFilter {
  constructor(
    private readonly contextService: ContextService,
    private readonly logger: AppLogger,
  ) {}

  catch(exception: HttpException, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();
    const status = exception.getStatus();
    const exceptionResponse = exception.getResponse();

    // Extract messages
    const messages = this.extractMessages(exceptionResponse);

    // Log error
    this.logger.error('HTTP Exception', exception, {
      status,
      path: request.url,
      method: request.method,
    });

    // Send response
    response.status(status).json({
      success: false,
      status_code: status,
      request_id: this.contextService.getRequestId(),
      messages,
      path: request.url,
    });
  }

  private extractMessages(response: string | object): string[] {
    if (typeof response === 'string') {
      return [response];
    }
    if (typeof response === 'object' && 'message' in response) {
      const msg = (response as any).message;
      return Array.isArray(msg) ? msg : [msg];
    }
    return ['An error occurred'];
  }
}
```

---

## Validation Errors

ValidationPipe automatically throws `BadRequestException` with detailed messages:

```typescript
// main.ts
app.useGlobalPipes(
  new ValidationPipe({
    whitelist: true,
    forbidNonWhitelisted: true,
    transform: true,
    exceptionFactory: (errors) => {
      const messages = errors.map((error) => {
        const constraints = Object.values(error.constraints || {});
        return constraints.join(', ');
      });
      return new BadRequestException(messages);
    },
  }),
);
```

Response:
```json
{
  "success": false,
  "status_code": 400,
  "request_id": "abc-123",
  "messages": [
    "email must be an email",
    "name must be longer than or equal to 2 characters"
  ],
  "path": "/api/v1/users"
}
```

---

## TypeORM Error Handling

Handle database-specific errors in the filter:

```typescript
@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost) {
    // Handle TypeORM unique constraint violation
    if (exception instanceof QueryFailedError) {
      const pgError = exception.driverError;
      
      // Unique violation (PostgreSQL error code 23505)
      if (pgError?.code === '23505') {
        return this.sendError(host, 409, ['Resource already exists']);
      }
      
      // Foreign key violation (23503)
      if (pgError?.code === '23503') {
        return this.sendError(host, 400, ['Referenced resource does not exist']);
      }
    }

    // Handle other exceptions...
  }
}
```

---

## Service Layer Error Handling

### Pattern 1: Throw Immediately

```typescript
@Injectable()
export class UserService {
  async findById(id: string): Promise<User> {
    const user = await this.userRepository.findOne({ where: { id } });
    
    if (!user) {
      throw new NotFoundException(`User with ID ${id} not found`);
    }
    
    return user;
  }

  async create(data: CreateUserInput): Promise<User> {
    const existing = await this.userRepository.findByEmail(data.email);
    
    if (existing) {
      throw new ConflictException('Email already in use');
    }

    return this.userRepository.save(data);
  }
}
```

### Pattern 2: Try-Catch for External Services

```typescript
@Injectable()
export class PaymentService {
  async processPayment(orderId: string, amount: number): Promise<PaymentResult> {
    try {
      const result = await this.stripeClient.charge(amount);
      return result;
    } catch (error) {
      this.logger.error('Payment failed', error, { orderId, amount });
      
      if (error instanceof StripeCardError) {
        throw new BadRequestException('Card was declined');
      }
      
      throw new InternalServerErrorException('Payment processing failed');
    }
  }
}
```

---

## Logging Errors

Always log errors with context:

```typescript
@Injectable()
export class OrderService {
  private logger = this.appLogger.forContext(OrderService.name);

  async createOrder(userId: string, items: OrderItem[]): Promise<Order> {
    try {
      const order = await this.processOrder(userId, items);
      this.logger.log('Order created', { orderId: order.id, userId });
      return order;
    } catch (error) {
      this.logger.error('Failed to create order', error, { userId, itemCount: items.length });
      throw error;
    }
  }
}
```

---

## Custom Exception Classes

For domain-specific errors, create custom exceptions:

```typescript
// src/common/errors/business.exception.ts
export class InsufficientStockException extends UnprocessableEntityException {
  constructor(productId: string, requested: number, available: number) {
    super(`Insufficient stock for product ${productId}. Requested: ${requested}, Available: ${available}`);
  }
}

export class PaymentDeclinedException extends BadRequestException {
  constructor(reason: string) {
    super(`Payment declined: ${reason}`);
  }
}

// Usage
if (product.stock < quantity) {
  throw new InsufficientStockException(product.id, quantity, product.stock);
}
```

---

## Error Handling Checklist

### Controller Level
- [ ] No try-catch needed (let filter handle)
- [ ] Input validation via DTOs
- [ ] Return proper HTTP status codes

### Service Level
- [ ] Throw specific HttpException subclasses
- [ ] Log errors with context
- [ ] Wrap external service calls in try-catch
- [ ] Never expose internal error details to clients

### Repository Level
- [ ] Let TypeORM errors bubble up
- [ ] No error handling (filter catches)

### Global Level
- [ ] `HttpExceptionFilter` registered globally
- [ ] `ValidationPipe` with custom error messages
- [ ] TypeORM errors handled appropriately

---

## HTTP Status Code Reference

| Status | Exception | Usage |
|--------|-----------|-------|
| 400 | `BadRequestException` | Invalid input format |
| 401 | `UnauthorizedException` | Missing/invalid auth token |
| 403 | `ForbiddenException` | Insufficient permissions |
| 404 | `NotFoundException` | Resource not found |
| 409 | `ConflictException` | Duplicate resource |
| 422 | `UnprocessableEntityException` | Business rule violation |
| 500 | `InternalServerErrorException` | Unexpected server error |
