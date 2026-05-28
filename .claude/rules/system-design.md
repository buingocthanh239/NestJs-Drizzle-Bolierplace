# System Design Principles

> Practical design principles for this NestJS backend project.

---

## Core Principles

### Design for Failure
- Every external call CAN fail — design for it
- Log errors with context for debugging
- Return meaningful error messages to clients
- Use transactions for multi-step database operations

### Keep It Simple
- Start simple, optimize when needed
- Don't add complexity for hypothetical future requirements
- Measure before optimizing

---

## Database Design

### Normalization
- Normalize data by default (avoid duplication)
- Denormalize only when query performance requires it

### Indexing Rules
```sql
-- ✅ Index columns used in WHERE, JOIN, ORDER BY
CREATE INDEX idx_users_email ON users(email);

-- ✅ Index foreign keys
CREATE INDEX idx_cats_owner_id ON cats(owner_id);

-- ❌ Don't index every column — indexes slow down writes
```

### N+1 Query Prevention
```typescript
// ❌ N+1: one query per cat
const cats = await this.catRepository.find();
for (const cat of cats) {
  cat.owner = await this.userRepository.findOneBy({ id: cat.ownerId });
}

// ✅ Single query with relations
const cats = await this.catRepository.find({
  relations: ['owner'],
});

// ✅ Or with QueryBuilder
const cats = await this.catRepository
  .createQueryBuilder('cat')
  .leftJoinAndSelect('cat.owner', 'owner')
  .getMany();
```

---

## API Design

### Idempotency
- GET, PUT, DELETE are idempotent by nature
- POST for create operations — client should handle duplicates
- For critical operations (payments), consider idempotency keys

### Pagination
This project uses offset-based pagination:
```
GET /api/v1/cats?page=1&limit=20
```

For large datasets, consider cursor-based pagination in the future.

### Response Times
| Operation | Target |
|-----------|--------|
| Simple CRUD | < 100ms |
| List with filters | < 300ms |
| Complex queries | < 1s |

---

## Reliability

### Health Checks
```
GET /api/health        → Is the service running?
GET /api/version       → Service version info
```

### Error Handling
- Use NestJS `HttpException` subclasses
- Log errors with request context
- Never expose stack traces to clients in production

### Graceful Shutdown
NestJS handles graceful shutdown by default. Ensure:
- Database connections are closed
- In-flight requests complete

---

## Scaling Considerations (Future)

When the project grows, consider:

| Need | Solution |
|------|----------|
| Read-heavy workload | Database read replicas |
| Expensive operations | Background job queue (BullMQ) |
| Frequent data access | Caching layer (Redis) |
| High availability | Load balancer + multiple instances |

Don't add these until measurements show they're needed.
