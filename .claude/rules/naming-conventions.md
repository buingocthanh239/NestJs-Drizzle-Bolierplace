# Naming Conventions

> Standard naming rules for database identifiers, environment variables, files, and more.

---

## 🗄️ Database Naming

### Tables
```sql
-- snake_case, plural nouns
users
cats
order_items
product_categories
user_role_mappings    -- junction tables: entity1_entity2_mappings
```

### Columns
```sql
-- snake_case
id                    -- primary key (always 'id', UUID)
user_id               -- foreign key: {referenced_table_singular}_id
created_at            -- timestamps: {event}_at
updated_at
deleted_at            -- soft delete
is_active             -- booleans: is_, has_, can_
has_verified_email
email                 -- data fields: plain descriptive name
full_name
```

### Indexes
```sql
-- Pattern: idx_{table}_{columns}
idx_users_email
idx_orders_user_id_created_at
idx_products_category_id_is_active

-- Unique indexes
uniq_users_email
uniq_products_sku
```

### Foreign Keys
```sql
-- Pattern: fk_{child_table}_{parent_table}
fk_orders_users
fk_order_items_orders
fk_order_items_products
```

---

## 🌍 Environment Variables

### Rules
- **UPPER_SNAKE_CASE** for all env vars
- Be descriptive, avoid abbreviations

### Project Variables (from .env.example)
```bash
# App
NODE_ENV=development          # development, production, test
APP_PORT=3000
ALLOWED_ORIGINS=http://localhost:3000

# Logging
LOG_LEVEL=info                # trace, debug, info, warn, error, fatal

# Database (PostgreSQL)
DATABASE_HOST=localhost
DATABASE_PORT=5432
DATABASE_USERNAME=postgres
DATABASE_PASSWORD=...
DATABASE_NAME=card_identifier
DATABASE_SYNCHRONIZE=false    # NEVER true in production

# Auth (iKame SLTeam SDK)
AUTH_SLTEAM_PROJECT_ID=...
AUTH_SLTEAM_ISSUER_ID=...
AUTH_SLTEAM_ANDROID_BUNDLE_ID=...
AUTH_SLTEAM_IOS_BUNDLE_ID=...
AUTH_SLTEAM_MODE=development  # development or production
```

---

## 📁 File & Folder Naming

### NestJS File Patterns
```
# TypeScript files: kebab-case with type suffix
cat.module.ts
cat.controller.ts
cat.service.ts
cat.service.spec.ts      # unit test
cat.repository.ts
cat.entity.ts

# DTOs
create-cat.dto.ts        # input DTO
update-cat.dto.ts        # input DTO
find-all-cats.dto.ts     # query DTO
cat.response.dto.ts      # output DTO
```

### Folder Structure
```
# Plural for collections
controllers/
services/
repositories/
entities/
dto/
  inputs/
  outputs/

# Singular for singletons
config/
database/
```

### Test Files
```
# Co-located with source, .spec.ts suffix
cat.service.ts
cat.service.spec.ts

# E2E tests in test/ folder
test/cats.e2e-spec.ts
```

### Config Files
```
.env.development
.env.production
.env.test
.env.example
```

---

## 🌐 URL / Route Naming

```
# Global prefix: /api
# Version in path: /v1

# REST: plural nouns, versioned
GET    /api/v1/cats
GET    /api/v1/cats/:id
POST   /api/v1/cats
PATCH  /api/v1/cats/:id
DELETE /api/v1/cats/:id

# Nested resources
GET    /api/v1/users/:id/cats
POST   /api/v1/users/:id/cats

# Multi-word paths: kebab-case
GET    /api/v1/user-profiles
GET    /api/v1/health-check

# Special endpoints
GET    /api/health          # Health check (no version)
GET    /api/version         # Version info (no version)
```

---

## 📝 Code Naming

### TypeScript/NestJS
```typescript
// Classes: PascalCase
class CatService {}
class CatController {}
class CreateCatDto {}

// Interfaces: PascalCase with I prefix (optional)
interface IUserInfo {}
interface CatRepository {}

// Variables and functions: camelCase
const catService = new CatService();
function findCatById(id: string) {}

// Constants: UPPER_SNAKE_CASE
const MAX_RETRY_COUNT = 3;
const DEFAULT_PAGE_SIZE = 20;

// Enums: PascalCase for name, UPPER_SNAKE_CASE for values
enum EAppRoles {
  ADMIN = 'admin',
  USER = 'user',
}

enum EOrderBy {
  ASC = 'ASC',
  DESC = 'DESC',
}
```

### Response Fields
```typescript
// Use snake_case in API responses
{
  "status_code": 200,
  "request_id": "abc-123",
  "total_items": 100,
  "current_page": 1,
  "items_per_page": 20
}
```

### Query Parameters
```typescript
// Use snake_case in API, map to camelCase in DTO
// API: ?sort_by=created_at&sort_order=desc
// DTO: sortBy, sortOrder (with @Expose mapping)
```
