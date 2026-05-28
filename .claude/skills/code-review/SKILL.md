---
name: Code Review & Quality
description: Six-axis code review for NestJS backend quality assessment
---

# Code Review & Quality Skill

## Philosophy

> "Approve a change when it definitely improves overall code health, even if it isn't perfect."

Progress over perfection. Continuous incremental improvement.

---

## Six-Axis Review Framework

### Axis 1: Correctness

**Questions to ask:**
- Does the implementation match the specification?
- Are edge cases handled?
- Are error paths covered with proper `HttpException`?
- Are there potential runtime issues?
  - Null/undefined access
  - Unhandled promise rejections
  - TypeORM relation not loaded

**NestJS-specific:**
- Does the service throw appropriate exceptions?
  ```typescript
  // ✅ Correct
  if (!user) throw new NotFoundException('User not found');
  
  // ❌ Missing error handling
  return this.userRepository.findOne({ where: { id } });
  ```
- Are DTOs properly validated with `class-validator`?

**Test adequacy:**
- Do tests verify the claimed behavior?
- Are negative cases tested (exceptions)?
- Would a bug slip through?

---

### Axis 2: Readability & Simplicity

**Questions to ask:**
- Can another engineer understand this without explanation?
- Are names clear and descriptive?
- Is control flow straightforward?
- Is the code organized logically?

**Complexity checks:**
- Deep nesting (> 3 levels)?
- Long functions (> 30 lines)?
- Long files (> 300 lines)?
- Clever tricks that obscure intent?

**NestJS patterns:**
```typescript
// ✅ Clear service method
async findById(id: string): Promise<User> {
  const user = await this.userRepository.findOne({ where: { id } });
  if (!user) throw new NotFoundException(`User ${id} not found`);
  return user;
}

// ❌ Too clever / unclear
async findById(id: string) {
  return (await this.userRepository.findOne({ where: { id } })) ?? (() => { throw new NotFoundException() })();
}
```

---

### Axis 3: Architecture & NestJS Patterns

**Module structure:**
- Does this follow NestJS module-based architecture?
- Are module boundaries respected?
- Is there proper separation: Controller → Service → Repository?
- Are dependencies injected correctly?

**Pattern compliance:**
```typescript
// ✅ Correct layer separation
// Controller handles HTTP, delegates to service
@Post()
async create(@Body() dto: CreateUserInput): Promise<UserOutput> {
  const user = await this.userService.create(dto);
  return UserOutput.fromEntity(user);
}

// ❌ Business logic in controller
@Post()
async create(@Body() dto: CreateUserInput) {
  const existing = await this.userRepository.findByEmail(dto.email);
  if (existing) throw new ConflictException();
  // ... more logic that belongs in service
}
```

**Base class usage:**
- Does entity extend `EntityBase`?
- Does repository extend `RepositoryBase`?
- Are response DTOs using the standard envelope?

**Over-engineering checks:**
- Is this simpler than it needs to be?
- Are there abstractions "for future use"?
- Would a simpler approach work?

---

### Axis 4: Security

**Input validation:**
- Are all DTOs decorated with `class-validator`?
- Are queries parameterized (no string concatenation)?
- Is `ValidationPipe` with `whitelist: true` applied?

**Authentication & Authorization:**
- Is `@Public()` used only where intended?
- Are `@Roles()` checks in place for protected resources?
- Is resource ownership verified?

```typescript
// ✅ Ownership check
async update(id: string, dto: UpdateInput, userId: string): Promise<Resource> {
  const resource = await this.findById(id);
  if (resource.userId !== userId) {
    throw new ForbiddenException('Not your resource');
  }
  return this.repository.save({ ...resource, ...dto });
}
```

**Secrets management:**
- No hardcoded secrets?
- Sensitive data excluded from logs?
- External data treated as untrusted?

---

### Axis 5: Performance

**TypeORM issues:**
- N+1 query patterns?
  ```typescript
  // ❌ N+1 Problem
  const users = await this.userRepository.find();
  for (const user of users) {
    user.orders = await this.orderRepository.find({ where: { userId: user.id } });
  }
  
  // ✅ Single query with relations
  const users = await this.userRepository.find({ relations: ['orders'] });
  ```
- Missing indexes for frequently queried columns?
- Unbounded queries (missing pagination)?
- SELECT * when only specific fields needed?

**Async handling:**
- Are async operations properly awaited?
- Could independent operations be parallelized with `Promise.all()`?

**Database:**
- Are transactions used for multi-step operations?
- Is pagination implemented for list endpoints?

---

### Axis 6: Testing

**Coverage:**
- Are new methods tested?
- Are error cases tested?
- Is the test structure following AAA pattern?

**Quality:**
```typescript
// ✅ Good test - clear, descriptive, complete
it('should throw NotFoundException when user does not exist', async () => {
  repository.findOne.mockResolvedValue(null);
  
  await expect(service.findById('non-existent')).rejects.toThrow(NotFoundException);
});

// ❌ Bad test - unclear, incomplete
it('handles error', async () => {
  expect(service.findById('')).rejects.toThrow();
});
```

**Mocking:**
- Are mocks realistic?
- Is over-mocking avoided?

---

## Change Sizing Guidelines

| Size | Lines | Guidance |
|------|-------|----------|
| **Ideal** | ~100 | Easy to review thoroughly |
| **Acceptable** | ~300 | Requires focused review |
| **Too Large** | 1000+ | Split into smaller PRs |

Each PR should be **one logical change**, not an entire feature.

---

## Comment Severity Labels

Use prefixes to clarify intent:

| Label | Meaning | Action Required |
|-------|---------|-----------------|
| (none) | Required change | Must fix before merge |
| `Critical:` | Merge blocker | Must fix before merge |
| `Nit:` | Minor/style | Optional, author's choice |
| `Optional:` | Suggestion | Consider, not required |
| `FYI:` | Informational | No action needed |

**Examples:**
```
Critical: This QueryBuilder uses string concatenation, allowing SQL injection.

The DTO is missing @IsUUID() validation on the id field.

Nit: Consider renaming `data` to `userData` for clarity.

Optional: You could use Promise.all() here for parallel execution.

FYI: We have a shared utility for this in `src/common/utils/`.
```

---

## Review Process

### Step 1: Understand Context

- What is this PR trying to achieve?
- Is there a linked issue or spec?
- What's the scope of changes?

### Step 2: Review Tests First

Tests reveal:
- What behavior is expected
- What edge cases are considered
- Whether coverage is adequate

### Step 3: Examine Implementation

Walk through changes with the 6 axes in mind.

### Step 4: Check NestJS Patterns

- [ ] Controllers only handle HTTP, delegate to services
- [ ] Services contain business logic
- [ ] Repositories handle data access
- [ ] DTOs have proper validation
- [ ] Entities extend `EntityBase`
- [ ] Proper exception types used

### Step 5: Categorize Findings

- **Must fix** — Correctness, security, critical bugs
- **Should fix** — Readability, architecture concerns
- **Consider** — Suggestions, style preferences

### Step 6: Provide Actionable Feedback

```
❌ "This is confusing"

✅ "This nested conditional is hard to follow. Consider extracting 
    the validation logic to a private method like `validateOrderTotal()`"
```

---

## Review Output Format

```markdown
## Review: [PR Title]

### Summary
[1-2 sentences on overall assessment]

### Critical Issues
- **[file:line]** [Issue description]

### Important
- **[file:line]** [Issue description]

### NestJS Pattern Issues
- **[file:line]** [Pattern violation]

### Suggestions
- **[file:line]** [Suggestion]

### Verdict
- [ ] Approve
- [ ] Request changes
- [ ] Needs discussion
```

---

## NestJS Review Checklist

### Controller
- [ ] No business logic (delegates to service)
- [ ] Swagger decorators present
- [ ] DTOs used for input/output
- [ ] Proper HTTP status codes

### Service
- [ ] Business logic contained here
- [ ] Proper exceptions thrown
- [ ] Logger injected and used
- [ ] No direct HTTP concerns

### Repository
- [ ] Extends `RepositoryBase`
- [ ] Parameterized queries
- [ ] Pagination for list queries
- [ ] No N+1 patterns

### DTO
- [ ] `class-validator` decorators
- [ ] `@ApiProperty()` for Swagger
- [ ] Input/Output separation
- [ ] `fromEntity()` helpers on outputs

### Entity
- [ ] Extends `EntityBase`
- [ ] Proper column decorators
- [ ] Indexes on queried fields
- [ ] Relations defined correctly

---

## Rules

- **Don't accept "I'll clean it up later"** — It won't happen
- **Remove dead code** — Don't comment it out
- **Review within 1 business day** — Faster is better
- **Be kind, not nice** — Honest feedback helps everyone
- **One approval minimum** — Before any merge
- **Run tests locally** — Before approving
