---
name: fix-issue
description: Analyze and fix a reported bug or issue systematically
---

# /fix-issue — Fix Issue Command

> "Fix root causes, not symptoms."

## Description

Analyze and fix a reported bug or issue systematically using the Prove-It pattern.

## Usage

Tell Claude: "Fix issue: [describe the issue]" or "Fix bug in [file/module]"

## Process

### 1. Understand the Issue

- Read the error message or bug description carefully
- Identify the affected component(s): Controller, Service, Repository, Entity
- Reproduce the issue locally if possible
- Check logs using Pino logger output

### 2. Root Cause Analysis

```bash
# Check recent git changes
git log --oneline -20

# Check changes in specific file
git log -p -- src/modules/[module]/services/[service].ts

# Review affected files
git diff HEAD~5 -- src/modules/[module]/
```

- Look for related tests that may reveal expected behavior
- Check TypeORM queries for N+1 or incorrect joins
- Verify DTO validation rules

### 3. Plan the Fix

- Identify the minimal change needed
- Consider side effects on other components
- Plan the regression test to add

### 4. Write Regression Test First (Prove-It Pattern)

```typescript
// The test should FAIL before the fix
it('should [expected behavior] (regression #issue-number)', async () => {
  // Arrange
  const input = { /* data that triggers the bug */ };
  
  // Act
  const result = await service.method(input);
  
  // Assert — this fails with current buggy code
  expect(result).toEqual(expected);
});
```

Run and confirm it **fails**:
```bash
yarn test -- --testPathPattern=[affected-service]
```

### 5. Implement the Fix

- Make the targeted fix
- Ensure code follows `.claude/rules/code-style.md`
- Handle errors per `.claude/rules/error-handling.md`
- Use NestJS patterns: `HttpException` subclasses, proper DI

### 6. Verify

```bash
# Run the regression test — should now PASS
yarn test -- --testPathPattern=[affected-service]

# Run full test suite
yarn test

# Run E2E tests if applicable
yarn test:e2e

# Check linting
yarn lint

# Build
yarn build
```

### 7. Commit

Follow `.claude/rules/git-workflow.md`:

```bash
git add [specific-files]
git commit -m "fix([scope]): [short description of the fix]

Closes #[issue-number]"
```

## NestJS-Specific Checklist

- [ ] Used correct `HttpException` subclass (`NotFoundException`, `BadRequestException`, etc.)
- [ ] Validated input with class-validator decorators if needed
- [ ] No N+1 queries introduced
- [ ] Transaction used if multiple DB operations
- [ ] Logged error with context using `AppLogger`
- [ ] Regression test added

## Output

- Root cause identified and documented
- Minimal fix implemented
- Regression test added
- All tests passing
- Clear commit message explaining the fix
