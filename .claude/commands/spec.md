---
name: spec
description: Spec before code — structured PRD creation for new features
---

# /spec — Specification-Driven Development

> "Plan the work, then work the plan."

## Purpose

Create a comprehensive specification document **before** writing any code. This ensures alignment on requirements, constraints, and acceptance criteria.

## Workflow

### Phase 1: Discovery (Ask Questions)

Before generating a spec, gather requirements by asking:

**Scope**
- What is the objective of this feature?
- Who are the target users?
- What problem does this solve?

**Features**
- What are the core features (MVP)?
- What are the acceptance criteria for each?
- What is explicitly out of scope?

**Technical**
- Any tech stack preferences or constraints?
- Integration points with existing systems?
- Performance requirements?

### Phase 2: Generate Specification

After discovery, produce `SPEC.md` with these sections:

```markdown
# Feature: [Name]

## Objective
[1-2 sentences describing the goal]

## Target Users
[Who will use this API and why]

## Core Features
1. [Feature A] — [Acceptance criteria]
2. [Feature B] — [Acceptance criteria]
3. [Feature C] — [Acceptance criteria]

## Out of Scope
- [What we're NOT building in this iteration]

## Technical Approach

### Module Structure
- Module name: `src/modules/[feature]/`
- Dependencies on other modules

### Entities
- Entity name and fields
- Relations to other entities
- Indexes needed

### API Endpoints
| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| POST | `/api/v1/[resources]` | Create | Required |
| GET | `/api/v1/[resources]` | List (paginated) | Required |
| GET | `/api/v1/[resources]/:id` | Get by ID | Required |
| PATCH | `/api/v1/[resources]/:id` | Update | Required |
| DELETE | `/api/v1/[resources]/:id` | Delete | Admin |

### DTOs
- Input DTOs with validation rules
- Output DTOs with field mappings

## Code Style
- Follow rules in `.claude/rules/`
- Extend `EntityBase` for entities
- Extend `RepositoryBase` for repositories
- Use `@CustomApiSuccessResponse` for Swagger

## Testing Strategy
- Unit tests for: Services (80% coverage)
- E2E tests for: Critical API paths
- Mock patterns: Repository mocks, Logger mocks

## Boundaries
### Always Do
- Use TypeORM QueryBuilder with parameters
- Validate all inputs with class-validator
- Log operations with AppLogger

### Ask First
- New dependencies
- Schema changes affecting other modules

### Never Do
- Raw SQL in services
- Business logic in controllers
- Skip authentication without @Public()
```

### Phase 3: Review & Confirm

- Present the spec to the user
- Confirm before proceeding to `/plan`
- Save as `SPEC.md` in project root or `docs/specs/[feature].md`

## Output

- `SPEC.md` — The specification document
- Clear alignment on what to build

## Next Step

After spec is approved, run `/plan` to decompose into tasks.
