# API Conventions — NestJS

## REST API Design Standards

### URL Structure
- Global prefix: `/api`
- Version in path: `/api/v1/cats`
- Use **kebab-case** for multi-word paths: `/api/v1/user-profiles`
- Use **plural nouns** for resource collections: `/api/v1/users`, `/api/v1/products`
- Nest related resources: `/api/v1/users/:id/orders`

### HTTP Methods
| Method | Usage |
|--------|-------|
| GET | Read resources (idempotent) |
| POST | Create new resource |
| PUT | Replace entire resource |
| PATCH | Partial update |
| DELETE | Remove resource |

### HTTP Status Codes
| Code | Meaning |
|------|---------|
| 200 | OK — Successful GET/PUT/PATCH |
| 201 | Created — Successful POST |
| 204 | No Content — Successful DELETE |
| 400 | Bad Request — Invalid input |
| 401 | Unauthorized — Not authenticated |
| 403 | Forbidden — No permission |
| 404 | Not Found |
| 409 | Conflict |
| 422 | Unprocessable Entity — Validation failed |
| 500 | Internal Server Error |

---

## Response Envelope

All responses use the envelope defined in `src/common/base/response.ts`.

### Success Response (Single Object)

```json
{
  "success": true,
  "status_code": 200,
  "request_id": "abc-123-def",
  "messages": ["ok"],
  "data": {
    "id": "uuid",
    "name": "Tom",
    "breed": "Persian"
  }
}
```

### Success Response (Paginated)

```json
{
  "success": true,
  "status_code": 200,
  "request_id": "abc-123-def",
  "messages": ["ok"],
  "data": {
    "items": [...],
    "total_items": 100,
    "item_count": 20,
    "items_per_page": 20,
    "total_pages": 5,
    "current_page": 1
  }
}
```

### Error Response

```json
{
  "success": false,
  "status_code": 404,
  "request_id": "abc-123-def",
  "messages": ["Cat with ID xyz not found"],
  "path": "/api/v1/cats/xyz"
}
```

---

## Naming Conventions

| Location | Convention | Example |
|----------|------------|---------|
| URL paths | kebab-case | `/api/v1/user-profiles` |
| Query params (API) | snake_case | `?sort_by=created_at&sort_order=desc` |
| DTO properties | camelCase | `sortBy`, `sortOrder` |
| Response fields | snake_case | `status_code`, `request_id`, `total_items` |

Use `@Expose({ name: 'snake_case' })` in DTOs to map snake_case query params to camelCase properties.

---

## Pagination & Filtering

```
GET /api/v1/cats?page=1&limit=20&sort_by=createdAt&sort_order=desc&search=tom
```

| Param | Type | Default | Description |
|-------|------|---------|-------------|
| `page` | number | 1 | Current page (1-based) |
| `limit` | number | 20 | Items per page (max 100) |
| `sort_by` | string | varies | Field to sort by |
| `sort_order` | string | ASC | ASC or DESC |
| `search` | string | — | Search term |

---

## Swagger Documentation

Every endpoint MUST have proper Swagger decorators:

```typescript
@ApiTags('cats')
@Controller('v1/cats')
export class CatController {
  @CustomApiSuccessResponse({
    dataModel: CatResponseDto,
    summary: 'Get cat by ID',
    description: 'Returns a single cat',
    status: HttpStatus.OK,
  })
  @ApiNotFoundResponse({ description: 'Cat not found' })
  @Get(':id')
  findOne(@Param('id', ParseUUIDPipe) id: string) {}

  @CustomApiPaginationResponse({
    dataModel: CatResponseDto,
    summary: 'List all cats',
    description: 'Returns paginated list of cats',
    status: HttpStatus.OK,
  })
  @Get()
  findAll(@Query() query: FindAllCatsDto) {}
}
```

Swagger UI available at `http://localhost:<PORT>/api/v1/docs` (development only).
