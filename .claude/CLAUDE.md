# Claude AI Agent Configuration

## Overview

This project is a **NestJS backend API** using TypeORM and PostgreSQL. Claude AI assists with structured workflows, specialized sub-agents, and mandatory coding standards.

---

## Tech Stack Summary

| Component | Technology |
|-----------|------------|
| **Framework** | NestJS 10 |
| **Language** | TypeScript (strict mode) |
| **Database** | PostgreSQL + TypeORM |
| **Auth** | @ikameglobal/slteam-sdk |
| **Validation** | class-validator + class-transformer |
| **Logging** | nestjs-pino (Pino) |
| **Context** | nestjs-cls |
| **API Docs** | Swagger (@nestjs/swagger) |
| **Testing** | Jest + supertest |

---

## Development Workflow

Follow this workflow for all feature development:

```
┌─────────────────────────────────────────────────────────────┐
│                                                             │
│   /spec  →  /plan  →  /build  →  /test  →  /review         │
│                                                             │
│   Define    Plan     Build     Verify    Review             │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

| Phase | Command | Purpose |
|-------|---------|---------|
| **Define** | `/spec` | Create PRD with objectives, scope, boundaries |
| **Plan** | `/plan` | Decompose into vertical slices with acceptance criteria |
| **Build** | `/build` | Implement incrementally using TDD (RED-GREEN-REFACTOR) |
| **Verify** | `/test` | Write and verify tests; use Prove-It for bug fixes |
| **Review** | `/review` | Five-axis code review before merge |

### Supporting Commands

| Command | Purpose |
|---------|---------|
| `/debug` | Systematic error diagnosis and root cause analysis |
| `/simplify` | Reduce complexity without changing behavior |
| `/fix-issue` | Analyze and fix reported issues |

---

## Core Principles

### Code Quality
- **Test-Driven Development** — Write failing tests first, then implement
- **Incremental Implementation** — Small vertical slices, always buildable
- **Five-Axis Review** — Correctness, Readability, Architecture, Security, Performance

### Philosophy
- Progress over perfection
- Fix root causes, not symptoms
- The simplest thing that could work
- Tests are proof, not afterthought

---

## Mandatory Rules

All rules in `.claude/rules/` are **mandatory** and must be followed:

### Code Quality
| Rule | Description |
|------|-------------|
| `clean-code.md` | Variables, functions, SOLID, async/await |
| `code-style.md` | Formatting, naming conventions |
| `error-handling.md` | NestJS HttpException, ExceptionFilter patterns |

### NestJS Specific
| Rule | Description |
|------|-------------|
| `nestjs-patterns.md` | Modules, DI, decorators, guards, interceptors |
| `database.md` | TypeORM entities, repositories, queries, migrations |

### Architecture & Design
| Rule | Description |
|------|-------------|
| `tech-stack.md` | Approved technologies (NestJS, PostgreSQL, TypeORM) |
| `system-design.md` | Design principles, N+1 prevention, scaling |
| `project-structure.md` | NestJS module-based architecture |
| `api-conventions.md` | REST standards, response envelopes |

### Data & Naming
| Rule | Description |
|------|-------------|
| `naming-conventions.md` | Database, files, env vars, code naming |

### Operations
| Rule | Description |
|------|-------------|
| `security.md` | **CRITICAL** — Never violate security rules |
| `testing.md` | Jest patterns, coverage thresholds |
| `git-workflow.md` | Branching strategy, conventional commits |

---

## Available Agents

Invoke the right agent for each task type:

### Development Agents
| Agent | When to Invoke |
|-------|---------------|
| 🔧 **Backend Developer** | APIs, services, repositories, TypeORM, background jobs |
| 🏗️ **Systems Architect** | Architecture decisions, ADRs, system design |

### Quality Agents
| Agent | When to Invoke |
|-------|---------------|
| 👀 **Code Reviewer** | Five-axis PR review, code quality assessment |
| 🧪 **Test Engineer** | Test strategy, TDD, coverage, bug reproduction |
| 🔒 **Security Auditor** | Vulnerability assessment, threat modeling |
| ✅ **QA Engineer** | Test plans, E2E tests, bug reports |

### Product Agents
| Agent | When to Invoke |
|-------|---------------|
| 📋 **Project Manager** | User stories, sprint planning, status reports |

---

## Available Skills

Specialized skills for complex operations:

| Skill | Description |
|-------|-------------|
| `tdd` | Test-Driven Development patterns |
| `code-review` | Five-axis review framework |
| `incremental-implementation` | Vertical slice development |
| `security-review` | Security audit checklist |

---

## Reference Checklists

Quick references in `.claude/references/`:

| Reference | Use For |
|-----------|---------|
| `nestjs-checklist.md` | Pre-deployment NestJS verification |
| `security-checklist.md` | Pre-deploy security verification |
| `testing-patterns.md` | Test structure and anti-patterns |

---

## Agent Behavior Guidelines

1. **Follow the workflow** — Use `/spec` → `/plan` → `/build` → `/review`
2. **Apply mandatory rules** — All rules in `.claude/rules/` are non-negotiable
3. **Test first** — Write failing tests before implementing
4. **Incremental changes** — Small commits, always buildable
5. **Explain before acting** — Describe changes before making them
6. **Fix root causes** — Don't patch symptoms
7. **Use NestJS patterns** — Modules, DI, decorators, guards, interceptors
8. **Extend base classes** — EntityBase, RepositoryBase
