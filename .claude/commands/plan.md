---
name: plan
description: Decompose specs into small, verifiable tasks with dependency ordering
---

# /plan — Planning & Task Breakdown

> "Vertical slices, not horizontal layers."

## Purpose

Transform a specification into an ordered list of small, verifiable tasks. Each task delivers end-to-end functionality.

## Prerequisites

- A specification exists (`SPEC.md` or described requirements)
- Understanding of the NestJS codebase structure

## Workflow

### Phase 1: Analysis (Read-Only)

1. **Read the spec** — Understand objectives and acceptance criteria
2. **Survey the codebase** — Check `src/modules/` for existing patterns
3. **Map dependencies** — Which modules, services, entities are involved?
4. **Check base classes** — Review `EntityBase`, `RepositoryBase` patterns

> **Do NOT modify code during planning.**

### Phase 2: Vertical Slicing

Break work into **vertical slices** — each slice delivers complete functionality through all NestJS layers:

```
❌ Horizontal (anti-pattern):
   Task 1: Create all entities
   Task 2: Create all repositories
   Task 3: Create all services
   Task 4: Create all controllers

✅ Vertical (correct):
   Task 1: User can create a cat (Entity + Repository + Service + Controller + DTOs + Test)
   Task 2: User can view cat list with pagination (Repository + Service + Controller + Test)
   Task 3: User can update a cat (Service + Controller + DTOs + Test)
```

### Phase 3: Task Definition

Each task must include:

```markdown
## Task: [Short description]

**Objective**: [What this achieves]

**Files to create/modify**:
- `src/modules/cat/entities/cat.entity.ts`
- `src/modules/cat/repositories/cat.repository.ts`
- `src/modules/cat/services/cat.service.ts`
- `src/modules/cat/services/cat.service.spec.ts`
- `src/modules/cat/controllers/cat.controller.ts`
- `src/modules/cat/dto/inputs/create-cat.input.ts`
- `src/modules/cat/dto/outputs/cat.output.ts`

**Acceptance Criteria**:
- [ ] Endpoint responds with correct status code
- [ ] Input validation works (class-validator)
- [ ] Response follows standard envelope (SuccessResponse)
- [ ] Unit test covers happy path and error cases

**Dependencies**: [Task IDs this depends on]

**Verification**:
- [ ] `yarn test -- --testPathPattern=cat.service` passes
- [ ] `yarn build` succeeds
- [ ] `yarn lint` passes
- [ ] Manual test via Swagger UI (if applicable)
```

### Phase 4: Ordering

Order tasks by:
1. **Foundation first** — DB models, types, shared utilities
2. **Risk-first** — Tackle uncertain/complex items early
3. **Dependencies** — Respect the dependency graph
4. **Quick wins** — Early momentum with smaller tasks

### Phase 5: Checkpoints

Insert checkpoints between major phases:

```markdown
---
## Checkpoint: Core CRUD Complete

**Verify before proceeding**:
- [ ] All CRUD operations work
- [ ] Test coverage > 80%
- [ ] No console errors
- [ ] Performance acceptable

---
```

## Output

Save to `tasks/` directory:

- `tasks/plan.md` — Full planning document with context
- `tasks/todo.md` — Actionable task checklist

```markdown
# TODO: [Feature Name]

## Phase 1: Foundation
- [ ] Task 1.1: [Description]
- [ ] Task 1.2: [Description]

## Checkpoint: Foundation Complete

## Phase 2: Core Features
- [ ] Task 2.1: [Description]
- [ ] Task 2.2: [Description]

## Checkpoint: Core Complete

## Phase 3: Polish
- [ ] Task 3.1: [Description]
```

## Next Step

After plan is approved, run `/build` to implement tasks incrementally.
