# Database — TypeORM + PostgreSQL

## Critical Rules

- **Never** set `synchronize: true` in production — use migrations
- **Never** write raw SQL with string concatenation — use parameterized queries
- **Always** extend `EntityBase` for new entities
- **Always** extend `RepositoryBase` for custom repositories
- **Always** use transactions for multi-step operations

---

## Entity Patterns

### Base Entity

All entities must extend `EntityBase`:

```typescript
// src/common/base/base.entity.ts
export class EntityBase {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}
```

### Feature Entity

```typescript
@Entity('cats')  // snake_case, plural
export class Cat extends EntityBase {
  @Column({ length: 100 })
  name: string;

  @Column({ type: 'int' })
  age: number;

  @Column({ length: 50 })
  breed: string;

  @Index()  // Always index foreign keys
  @Column({ name: 'owner_id', nullable: true })
  ownerId: string | null;

  @ManyToOne(() => User, (user) => user.cats)
  @JoinColumn({ name: 'owner_id' })
  owner: User;
}
```

### Entity with Relations

```typescript
@Entity('orders')
export class Order extends EntityBase {
  @Index()
  @Column({ name: 'user_id' })
  userId: string;

  @ManyToOne(() => User, (user) => user.orders)
  @JoinColumn({ name: 'user_id' })
  user: User;

  @OneToMany(() => OrderItem, (item) => item.order, { cascade: true })
  items: OrderItem[];

  @Column({ type: 'decimal', precision: 10, scale: 2 })
  total: number;

  @Index()
  @Column({ type: 'enum', enum: OrderStatus, default: OrderStatus.PENDING })
  status: OrderStatus;
}
```

### Soft Delete Pattern

```typescript
@Entity('users')
export class User extends EntityBase {
  @Column({ name: 'deleted_at', nullable: true })
  deletedAt: Date | null;
}

// In repository
async softDelete(id: string): Promise<void> {
  await this.update(id, { deletedAt: new Date() });
}

async findActive(): Promise<User[]> {
  return this.find({ where: { deletedAt: IsNull() } });
}
```

### Entity Checklist

- [ ] Extends `EntityBase`
- [ ] Table name: snake_case, plural
- [ ] Column names: snake_case
- [ ] Foreign keys have `@Index()`
- [ ] Column types specified explicitly
- [ ] Relations defined with proper decorators

---

## Repository Patterns

### Base Repository

```typescript
// src/common/base/repositories.ts
export class RepositoryBase<T> extends Repository<T> {
  async parsePaginate(
    queryBuilder: SelectQueryBuilder<T>,
    options: { page: number; limit: number },
  ): Promise<PaginationDataResponse<T>> {
    const [items, total] = await queryBuilder
      .skip((options.page - 1) * options.limit)
      .take(options.limit)
      .getManyAndCount();

    return {
      items,
      total_items: total,
      total_pages: Math.ceil(total / options.limit),
      current_page: options.page,
      items_per_page: options.limit,
      item_count: items.length,
    };
  }
}
```

### Feature Repository

```typescript
@Injectable()
export class CatRepository extends RepositoryBase<Cat> {
  constructor(@InjectRepository(Cat) repo: Repository<Cat>) {
    super(repo.target, repo.manager, repo.queryRunner);
  }

  async findByName(name: string): Promise<Cat | null> {
    return this.findOne({ where: { name } });
  }

  async searchCats(query: FindAllCatsDto): Promise<PaginationDataResponse<Cat>> {
    const qb = this.createQueryBuilder('cat');

    if (query.search) {
      qb.where('cat.name ILIKE :search OR cat.breed ILIKE :search', {
        search: `%${query.search}%`,
      });
    }

    if (query.sortBy && query.sortOrder) {
      qb.orderBy(`cat.${query.sortBy}`, query.sortOrder);
    } else {
      qb.orderBy('cat.createdAt', 'DESC');
    }

    return this.parsePaginate(qb, {
      page: query.page || 1,
      limit: query.limit || 20,
    });
  }
}
```

---

## QueryBuilder Patterns

### Select Specific Columns

```typescript
// ✅ Select only needed fields for performance
const cats = await this.createQueryBuilder('cat')
  .select(['cat.id', 'cat.name', 'cat.breed'])
  .where('cat.ownerId = :ownerId', { ownerId })
  .getMany();
```

### Join and Select Relations

```typescript
// Left join (cat may not have owner)
const cat = await this.createQueryBuilder('cat')
  .leftJoinAndSelect('cat.owner', 'owner')
  .where('cat.id = :id', { id })
  .getOne();

// Inner join (cat must have owner)
const cats = await this.createQueryBuilder('cat')
  .innerJoinAndSelect('cat.owner', 'owner')
  .getMany();

// Join without selecting (for filtering only)
const cats = await this.createQueryBuilder('cat')
  .innerJoin('cat.owner', 'owner')
  .where('owner.isActive = :isActive', { isActive: true })
  .getMany();
```

### Aggregations

```typescript
// Count
const count = await this.createQueryBuilder('cat')
  .where('cat.ownerId = :ownerId', { ownerId })
  .getCount();

// Sum
const result = await this.createQueryBuilder('order')
  .select('SUM(order.total)', 'sum')
  .where('order.userId = :userId', { userId })
  .getRawOne();

// Group by
const catsByBreed = await this.createQueryBuilder('cat')
  .select('cat.breed', 'breed')
  .addSelect('COUNT(*)', 'count')
  .groupBy('cat.breed')
  .getRawMany();
```

---

## N+1 Query Prevention

```typescript
// ❌ N+1 Problem — N extra queries!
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

## Transactions

### Using DataSource.transaction()

```typescript
@Injectable()
export class OrderService {
  constructor(private dataSource: DataSource) {}

  async createOrder(userId: string, items: CreateOrderItemDto[]): Promise<Order> {
    return this.dataSource.transaction(async (manager) => {
      // Create order
      const order = manager.create(Order, {
        userId,
        status: OrderStatus.PENDING,
        total: 0,
      });
      await manager.save(order);

      // Create items
      let total = 0;
      for (const item of items) {
        const product = await manager.findOne(Product, {
          where: { id: item.productId },
        });

        if (!product) {
          throw new NotFoundException(`Product ${item.productId} not found`);
        }

        const orderItem = manager.create(OrderItem, {
          orderId: order.id,
          productId: item.productId,
          quantity: item.quantity,
          price: product.price,
        });
        await manager.save(orderItem);

        total += product.price * item.quantity;
      }

      // Update total
      order.total = total;
      await manager.save(order);

      return order;
    });
  }
}
```

### Using QueryRunner (More Control)

```typescript
async transferFunds(fromId: string, toId: string, amount: number): Promise<void> {
  const queryRunner = this.dataSource.createQueryRunner();
  await queryRunner.connect();
  await queryRunner.startTransaction();

  try {
    await queryRunner.manager.decrement(Account, { id: fromId }, 'balance', amount);
    await queryRunner.manager.increment(Account, { id: toId }, 'balance', amount);

    await queryRunner.commitTransaction();
  } catch (error) {
    await queryRunner.rollbackTransaction();
    throw error;
  } finally {
    await queryRunner.release();
  }
}
```

---

## Migrations

### Commands

```bash
# Generate migration from entity changes
yarn migration:generate src/database/migrations/MigrationName

# Create empty migration
yarn migration:create src/database/migrations/MigrationName

# Run pending migrations
yarn migration:run

# Revert last migration
yarn migration:revert
```

### Creating Tables

```typescript
export class CreateCatsTable1234567890 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE "cats" (
        "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        "name" VARCHAR(100) NOT NULL,
        "age" INTEGER NOT NULL,
        "breed" VARCHAR(50) NOT NULL,
        "owner_id" UUID,
        "created_at" TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        "updated_at" TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    await queryRunner.query(`
      CREATE INDEX "idx_cats_owner_id" ON "cats" ("owner_id")
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX "idx_cats_owner_id"`);
    await queryRunner.query(`DROP TABLE "cats"`);
  }
}
```

### Adding Columns

```typescript
export class AddCatColor1234567891 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "cats" ADD COLUMN "color" VARCHAR(50)
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "cats" DROP COLUMN "color"
    `);
  }
}
```

### Migration Rules

- Always write both `up()` and `down()` methods
- Test `down()` migration before deploying
- Never modify existing migrations — create new ones
- Name migrations descriptively

---

## Indexing

### When to Index

```typescript
// ✅ Index foreign keys
@Index()
@Column({ name: 'owner_id' })
ownerId: string;

// ✅ Index frequently filtered columns
@Index()
@Column({ type: 'enum', enum: Status })
status: Status;

// ✅ Composite index for common query patterns
@Entity()
@Index(['ownerId', 'status'])
export class Cat extends EntityBase {}

// ✅ Unique index
@Index({ unique: true })
@Column()
email: string;
```

### When NOT to Index

- Low cardinality columns (boolean, small enums)
- Columns rarely used in WHERE/ORDER BY
- Small tables (< 1000 rows)

---

## Query Safety

### Always Use Parameters

```typescript
// ✅ Safe — parameterized
const cats = await this.createQueryBuilder('cat')
  .where('cat.name ILIKE :search', { search: `%${query}%` })
  .getMany();

// ❌ SQL Injection — NEVER do this
const cats = await this.query(`SELECT * FROM cats WHERE name = '${name}'`);
```

### Never Log Sensitive Data

```typescript
// ❌ Never
this.logger.log('User query', { password });

// ✅ Correct
this.logger.log('User query', { userId, email });
```

---

## Performance Tips

### Batch Operations

```typescript
// ✅ Batch insert
const entities = items.map((item) => this.repository.create(item));
await this.repository.save(entities);

// ✅ Batch update
await this.repository
  .createQueryBuilder()
  .update(Cat)
  .set({ isActive: false })
  .where('ownerId = :ownerId', { ownerId })
  .execute();

// ✅ Batch delete
await this.repository
  .createQueryBuilder()
  .delete()
  .from(Session)
  .where('expiresAt < :now', { now: new Date() })
  .execute();
```

### Pagination

```typescript
// ✅ Always paginate list queries
const [items, total] = await this.createQueryBuilder('cat')
  .orderBy('cat.createdAt', 'DESC')
  .skip((page - 1) * limit)
  .take(limit)
  .getManyAndCount();
```

---

## Common Gotchas

### Entity vs Plain Object

```typescript
// findOne returns Entity with methods
const cat = await this.catRepository.findOne({ where: { id } });
cat.someMethod();  // Works

// getRawOne returns plain object
const result = await this.catRepository
  .createQueryBuilder('cat')
  .select(['cat.id', 'cat.name'])
  .getRawOne();
result.someMethod();  // TypeError — not an entity
```

### Cascade Operations

```typescript
// Be careful with cascade — can have unintended side effects
@OneToMany(() => OrderItem, (item) => item.order, { cascade: true })
items: OrderItem[];

// When you save order, items are also saved
const order = new Order();
order.items = [new OrderItem(), new OrderItem()];
await this.orderRepository.save(order);  // Saves order AND items
```

---

## Naming Conventions

| Type | Convention | Example |
|------|------------|---------|
| Table | snake_case, plural | `cats`, `order_items` |
| Column | snake_case | `created_at`, `owner_id` |
| Index | `idx_{table}_{columns}` | `idx_cats_owner_id` |
| Foreign Key | `fk_{table}_{ref_table}` | `fk_cats_users` |
| Unique | `uniq_{table}_{column}` | `uniq_users_email` |
