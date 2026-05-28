---
name: security-review
description: Security audit checklist for NestJS backend with TypeORM
---

# Security Review Skill

## Purpose

Systematically scan the NestJS codebase for security vulnerabilities and produce a prioritized report.

---

## Checklist

### 🔴 Critical (Check First)

#### Hardcoded Secrets
- [ ] No secrets, API keys, passwords in source files
  ```bash
  grep -rn --include="*.ts" -E "(password|secret|api_key|token)\s*[:=]\s*['\"][^'\"]{8,}" src/
  ```
- [ ] `.env` files not committed
  ```bash
  git log --all --full-history -- "*.env"
  ```
- [ ] No secrets in `ConfigModule` defaults
  ```bash
  grep -rn "default:" src/config/ | grep -iE "(password|secret|key)"
  ```

#### SQL/NoSQL Injection
- [ ] No string concatenation in TypeORM queries
  ```bash
  grep -rn "createQueryBuilder" src/ -A 5 | grep -E "\\\$\{|\+ "
  ```
- [ ] All QueryBuilder uses parameterized queries
  ```typescript
  // ✅ Good
  .where('user.email = :email', { email })
  
  // ❌ Bad
  .where(`user.email = '${email}'`)
  ```
- [ ] No raw SQL with user input
  ```bash
  grep -rn "\.query(" src/ | grep -v "\.spec\."
  ```

#### Code Injection
- [ ] No `eval()` or `new Function()` with user input
  ```bash
  grep -rn "eval\|new Function" src/
  ```

---

### 🟠 High Priority

#### Authentication Issues
- [ ] `AuthGuard` applied globally in `app.module.ts`
- [ ] `@Public()` decorator only on intended routes
  ```bash
  grep -rn "@Public()" src/modules/
  ```
- [ ] No auth bypass in custom guards
- [ ] JWT secret from environment (not hardcoded)
  ```bash
  grep -rn "secret:" src/ | grep -v "configService\|process.env"
  ```

#### Authorization Issues
- [ ] `@Roles()` decorator used with `RolesGuard`
- [ ] Resource ownership verified in services
  ```typescript
  // ✅ Must check ownership
  if (resource.userId !== currentUser.id) {
    throw new ForbiddenException();
  }
  ```
- [ ] No privilege escalation paths

#### Input Validation
- [ ] `ValidationPipe` configured globally with strict options
  ```typescript
  new ValidationPipe({
    whitelist: true,           // ✅ Strip unknown properties
    forbidNonWhitelisted: true, // ✅ Reject unknown properties
    transform: true,
  })
  ```
- [ ] All DTOs use `class-validator` decorators
- [ ] `@IsUUID()` on ID parameters
- [ ] String length limits with `@MaxLength()`
- [ ] No `@Allow()` or `@IsOptional()` on sensitive fields

#### Password Security
- [ ] Passwords hashed with bcrypt (rounds >= 12)
  ```bash
  grep -rn "bcrypt" src/
  ```
- [ ] No plain text password storage
- [ ] No passwords in logs
  ```bash
  grep -rn "password" src/ | grep -iE "(log|console)"
  ```

---

### 🟡 Medium Priority

#### HTTP Security Headers
- [ ] Helmet middleware enabled
  ```bash
  grep -rn "helmet" src/main.ts
  ```
- [ ] CORS not set to `origin: '*'` in production
  ```bash
  grep -rn "origin:" src/ | grep -E "\*|true"
  ```

#### Rate Limiting
- [ ] Rate limiting on auth endpoints (`/auth/login`, `/auth/register`)
- [ ] Rate limiting on sensitive operations

#### Dependency Vulnerabilities
```bash
yarn audit --level moderate
```

#### Logging Security
- [ ] Sensitive fields redacted in Pino config
  ```typescript
  redact: ['req.headers.authorization', 'password', 'token', 'secret']
  ```
- [ ] No user passwords in error logs
- [ ] No tokens in request/response logs

#### TypeORM Security
- [ ] `synchronize: false` in production
  ```bash
  grep -rn "synchronize" src/
  ```
- [ ] No cascade delete without intention
- [ ] Soft delete implemented where needed

---

### 🟢 Low / Informational

#### Error Handling
- [ ] `HttpExceptionFilter` doesn't expose stack traces
- [ ] Generic error messages for auth failures
  ```typescript
  // ✅ Good - doesn't reveal if user exists
  throw new UnauthorizedException('Invalid credentials');
  
  // ❌ Bad - reveals user existence
  throw new UnauthorizedException('Password incorrect');
  ```

#### Cookie Security (if applicable)
- [ ] `HttpOnly: true`
- [ ] `Secure: true` in production
- [ ] `SameSite: 'strict'` or `'lax'`

#### API Security
- [ ] No sensitive data in URL parameters
- [ ] Pagination limits enforced
  ```typescript
  @Max(100)
  limit: number = 20;
  ```
- [ ] No mass assignment vulnerabilities (whitelist DTOs)

---

## NestJS-Specific Checks

### Guards & Decorators

```bash
# Find all @Public() usages - review each
grep -rn "@Public()" src/modules/

# Find routes without guards
grep -rn "@Get\|@Post\|@Put\|@Patch\|@Delete" src/modules/ | head -20
```

### Verify Global Guard Setup

```typescript
// app.module.ts or main.ts should have:
app.useGlobalGuards(new AuthGuard());

// Or via APP_GUARD provider
{ provide: APP_GUARD, useClass: AuthGuard }
```

### Check ValidationPipe Config

```typescript
// main.ts must have:
app.useGlobalPipes(
  new ValidationPipe({
    whitelist: true,
    forbidNonWhitelisted: true,
    transform: true,
  }),
);
```

---

## Commands

```bash
# Dependency audit
yarn audit --level moderate

# Check for secret patterns
grep -rn --include="*.ts" \
  -E "(password|secret|api_key|token)\s*[:=]\s*['\"][^'\"]{8,}" src/

# Find @Public routes
grep -rn "@Public()" src/

# Find raw queries
grep -rn "\.query(" src/ | grep -v "\.spec\."

# Check CORS config
grep -rn "cors\|origin:" src/main.ts src/config/

# Check Helmet
grep -rn "helmet" src/main.ts
```

---

## Output Format

```markdown
# Security Review Report — [Date]

## Project: [Project Name]

## Summary
- Critical Issues: X
- High Priority: X
- Medium Priority: X
- Low Priority: X

## 🔴 Critical Issues
| Issue | Location | Description | Fix |
|-------|----------|-------------|-----|
| SQL Injection | `user.repository.ts:45` | String concat in query | Use parameterized query |

## 🟠 High Priority Issues
| Issue | Location | Description | Fix |
|-------|----------|-------------|-----|

## 🟡 Medium Priority Issues
| Issue | Location | Description | Fix |
|-------|----------|-------------|-----|

## 🟢 Low Priority / Informational
| Issue | Location | Description |
|-------|----------|-------------|

## Recommendations
1. [Prioritized action items]
2. ...

## Commands Run
- `yarn audit`: [Result summary]
- Secret scan: [Result summary]
```

---

## Verification Checklist

- [ ] Secrets scan completed
- [ ] SQL injection patterns checked
- [ ] Auth guards verified
- [ ] ValidationPipe configured correctly
- [ ] Dependencies audited
- [ ] Logging redaction confirmed
- [ ] CORS/Helmet configured
- [ ] Report generated with findings
