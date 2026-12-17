# FocusHub Restructure Design Specification

**Date:** 2026-12-17  
**Status:** Approved — Ready for Implementation Planning  
**Project:** ADHD Personal Dashboard / FocusHub  
**Classification:** Architectural — Full project restructure

---

## 1. Executive Summary

Transform the current single-folder Cloudflare Workers project into a **world-class, maintainable monorepo** with:
- Modular backend architecture (routes → services → repositories)
- Modern frontend tooling (Vite + TypeScript + vanilla components)
- Shared type-safe contracts between client and server
- Comprehensive testing (Vitest + MSW + Playwright)
- Automated CI/CD with preview deployments
- Professional documentation and developer experience

**Target outcomes:** Production-ready deployment, open-source quality, long-term maintainability for solo developer.

---

## 2. Current State Analysis

### Existing Structure
```
focushub/
├── src/index.ts           # 694 lines — all routes, middleware, services, types
├── public/                # Vanilla JS + CSS (no build step)
├── gmail-bridge/Code.gs   # Google Apps Script
├── local-launcher/        # PowerShell launcher config
├── schema.sql + migrations
├── package.json           # Hono, Wrangler, TypeScript
└── wrangler.jsonc
```

### Pain Points
| Area | Issue |
|------|-------|
| **Backend** | Single 694-line file mixes routes, business logic, DB queries, types |
| **Frontend** | No build step, no TypeScript, no linting, no component structure |
| **Types** | Duplicated between worker and frontend (implicit via JS) |
| **Testing** | Zero tests |
| **CI/CD** | None |
| **Docs** | Only inline comments |
| **DX** | No editor config, no pre-commit hooks, no env examples |

---

## 3. Target Architecture

### 3.1 Repository Root (Monorepo with pnpm Workspaces)

```
focushub/
├── .github/
│   ├── workflows/           # CI/CD pipelines
│   ├── ISSUE_TEMPLATE/      # Bug, feature, question templates
│   ├── PULL_REQUEST_TEMPLATE.md
│   └── dependabot.yml
├── .vscode/
│   ├── settings.json        # Editor settings, format on save
│   ├── extensions.json      # Recommended extensions
│   └── launch.json          # Debug configurations
├── docs/
│   ├── architecture.md
│   ├── api.md
│   ├── setup.md
│   ├── deployment.md
│   ├── contributing.md
│   └── adr/
├── apps/
│   ├── worker/              # Cloudflare Worker (backend)
│   └── web/                 # Frontend (Vite + vanilla TS)
├── shared/                  # Shared types, constants, validation
├── tools/                   # Build scripts, migration helpers
├── .editorconfig
├── .eslintrc.json
├── .prettierrc
├── .gitignore
├── package.json             # Root workspace scripts
├── pnpm-workspace.yaml
├── tsconfig.json            # Root TypeScript config (references)
├── turbo.json               # Turborepo for build caching
└── README.md
```

### 3.2 Worker Module Structure (`apps/worker/`)

```
apps/worker/
├── src/
│   ├── index.ts             # Entry point — composes routes
│   ├── app.ts               # Hono factory, middleware registration
│   ├── config/
│   │   ├── env.ts           # Zod-validated Env schema
│   │   └── constants.ts     # App constants
│   ├── middleware/
│   │   ├── auth.ts          # requireAuth, optionalAuth
│   │   ├── error-handler.ts # Global error handling
│   │   ├── cors.ts
│   │   └── rate-limit.ts
│   ├── routes/              # Feature route modules (thin)
│   │   ├── health.ts
│   │   ├── auth.ts
│   │   ├── tasks.ts
│   │   ├── links.ts
│   │   ├── gmail.ts
│   │   ├── books.ts
│   │   └── reading.ts
│   ├── services/            # Business logic (testable, no framework deps)
│   │   ├── gmail-bridge.ts
│   │   ├── calendar.ts
│   │   ├── book-rotation.ts
│   │   └── reading-slots.ts
│   ├── repositories/        # Data access (D1 abstraction)
│   │   ├── tasks.ts
│   │   ├── links.ts
│   │   └── books.ts
│   ├── types/
│   │   ├── api.ts           # Request/Response DTOs
│   │   ├── domain.ts        # Task, Link, Book, GmailMessage, CalendarEvent
│   │   └── env.ts
│   ├── utils/
│   │   ├── crypto.ts
│   │   ├── date.ts
│   │   └── validation.ts    # Zod schemas
│   └── db/
│       ├── schema.sql       # Consolidated schema
│       └── migrations/      # Numbered .sql files
├── wrangler.jsonc
├── package.json
├── tsconfig.json
├── vitest.config.ts
└── .env.example
```

**Layer Responsibilities:**
- **Routes** — HTTP concerns only: parsing, validation, status codes, delegation
- **Services** — Pure business logic: rotation algorithms, schedule analysis, external API clients
- **Repositories** — SQL queries, D1 bindings, transaction management
- **Types** — Single source of truth, shared via `shared/` package

### 3.3 Web Module Structure (`apps/web/`)

```
apps/web/
├── src/
│   ├── main.ts              # Vite entry, mounts app
│   ├── app.ts               # Boot sequence, auth check, data loading
│   ├── state/               # Reactive store (pub/sub, no deps)
│   │   ├── store.ts
│   │   ├── tasks.ts
│   │   ├── links.ts
│   │   ├── books.ts
│   │   ├── gmail.ts
│   │   ├── reading.ts
│   │   └── ui.ts
│   ├── api/                 # Typed API client (uses shared types)
│   │   ├── client.ts
│   │   ├── tasks.ts
│   │   ├── links.ts
│   │   ├── gmail.ts
│   │   ├── books.ts
│   │   └── reading.ts
│   ├── components/          # Vanilla components (class-based, render())
│   │   ├── header/
│   │   ├── capture/
│   │   ├── tasks/
│   │   ├── links/
│   │   ├── gmail/
│   │   ├── books/
│   │   ├── modals/
│   │   └── toast/
│   ├── styles/
│   │   ├── main.css
│   │   ├── variables.css
│   │   ├── reset.css
│   │   ├── components/
│   │   └── utilities.css
│   ├── utils/
│   │   ├── dom.ts
│   │   ├── date.ts
│   │   ├── audio.ts
│   │   └── storage.ts
│   └── types/
│       └── ui.ts
├── index.html
├── public/
├── package.json
├── tsconfig.json
├── vite.config.ts
├── vitest.config.ts
├── .env.example
└── .prettierrc
```

**Frontend Principles:**
- **No framework** — Vanilla TypeScript components with `render()` method
- **Reactive store** — Simple observable pattern, ~50 lines
- **Typed API** — `shared` package types + Zod runtime validation
- **CSS architecture** — Custom properties + component-scoped files + utilities

### 3.4 Shared Package (`shared/`)

```
shared/
├── src/
│   ├── types/
│   │   ├── api.ts
│   │   ├── domain.ts
│   │   ├── env.ts
│   │   └── index.ts
│   ├── constants/
│   │   ├── api.ts
│   │   ├── books.ts
│   │   └── index.ts
│   ├── validation/
│   │   ├── schemas.ts
│   │   └── index.ts
│   └── index.ts
├── package.json
├── tsconfig.json
└── vitest.config.ts
```

**Exports:** Domain types, API contracts, Zod schemas, constants — consumed by both `worker` and `web`.

---

## 4. Technical Decisions

| Decision | Choice | Rationale |
|----------|--------|-----------|
| **Package manager** | pnpm | Fast, disk-efficient, workspaces native |
| **Build orchestration** | Turborepo | Caching, parallel execution, pipeline definition |
| **Backend framework** | Hono (existing) | Lightweight, Cloudflare-native, typed routes |
| **Validation** | Zod | Runtime + compile-time, shared schemas |
| **Frontend build** | Vite | HMR, TypeScript, tiny bundle, framework-agnostic |
| **State management** | Custom reactive store | Zero deps, ~50 lines, sufficient for app scope |
| **Component model** | Vanilla TS classes | No runtime overhead, easy to migrate later |
| **Testing (unit/integration)** | Vitest + Miniflare + MSW | Native Workers support, fast, great DX |
| **Testing (E2E)** | Playwright | Real browser, reliable, good debugging |
| **Linting** | ESLint (typescript-eslint) | Industry standard, configurable |
| **Formatting** | Prettier | Opinionated, zero config |
| **Git hooks** | Husky + lint-staged | Pre-commit quality gates |
| **Commits** | Conventional Commits | Semantic versioning, changelog generation |
| **Deploy (preview)** | Cloudflare Pages + Workers | Native, free tier generous, instant rollbacks |
| **Deploy (prod)** | Cloudflare Workers (main branch) | Same runtime, zero-downtime |

---

## 5. Migration Strategy

### Phase 1: Foundation (Week 1)
1. Initialize monorepo structure with pnpm workspaces
2. Set up root configs: TypeScript, ESLint, Prettier, Turborepo
3. Create `shared/` package with extracted types/constants
4. Configure GitHub Actions CI (lint, typecheck, test placeholders)
5. Add Husky + lint-staged + commitlint

### Phase 2: Worker Restructure (Week 1-2)
1. Create `apps/worker/` with modular structure
2. Extract routes → `routes/`, services → `services/`, repos → `repositories/`
3. Add Zod validation schemas for all endpoints
4. Write unit tests for services (book-rotation, reading-slots, gmail-bridge)
5. Write integration tests for routes using Miniflare
6. Consolidate `schema.sql` + migrations into `db/migrations/`

### Phase 3: Frontend Modernization (Week 2)
1. Create `apps/web/` with Vite + TypeScript
2. Build reactive store and typed API client (using `shared`)
3. Refactor `app.js` into component hierarchy
4. Split `styles.css` into component-scoped CSS modules
5. Write component logic tests (Vitest + JSDOM)
6. Add Playwright E2E for critical flows (auth, task CRUD, timer)

### Phase 4: CI/CD & Polish (Week 2-3)
1. Preview deployment workflow (PR → Cloudflare preview URLs)
2. Production deployment workflow (main → production)
3. Dependabot + release automation
4. Complete documentation (architecture, API, setup, deployment, contributing)
5. ADR for key decisions
6. Final verification, cleanup

---

## 6. Testing Strategy Detail

### Worker Tests (`apps/worker/`)
```
src/
├── services/
│   ├── book-rotation.test.ts      # Pure logic, no deps
│   ├── reading-slots.test.ts      # Pure function, parametrized
│   └── gmail-bridge.test.ts       # MSW mocks Apps Script
├── repositories/
│   ├── tasks.test.ts              # Miniflare D1 integration
│   ├── links.test.ts
│   └── books.test.ts
└── routes/
    ├── tasks.test.ts              # Full HTTP integration
    ├── auth.test.ts
    └── ...
```

### Web Tests (`apps/web/`)
```
src/
├── state/
│   ├── store.test.ts
│   └── tasks.test.ts
├── api/
│   └── client.test.ts             # MSW mocks worker
├── components/
│   ├── tasks/
│   │   └── TaskItem.test.ts
│   └── timer/
│       └── TimerWidget.test.ts
└── e2e/ (Playwright)
    ├── auth.spec.ts
    ├── tasks-crud.spec.ts
    ├── focus-timer.spec.ts
    └── gmail-triage.spec.ts
```

**Coverage Targets:** 80% lines, 70% branches, 80% functions — enforced in CI.

---

## 7. CI/CD Pipeline

### `.github/workflows/ci.yml`
```yaml
# On: push, pull_request
# Jobs:
#   - lint: ESLint + Prettier check
#   - typecheck: tsc --noEmit (all packages)
#   - test:unit: vitest run --coverage
#   - test:e2e: playwright (on PR only, manual trigger)
#   - build:worker: wrangler deploy --dry-run
#   - build:web: vite build
```

### `.github/workflows/deploy-preview.yml`
```yaml
# On: pull_request (opened, synchronize)
# Deploys: Worker to preview namespace, Web to Cloudflare Pages preview
# Comments PR with preview URLs
```

### `.github/workflows/deploy-production.yml`
```yaml
# On: push to main (after CI passes)
# Deploys: Worker to production, Web to Cloudflare Pages production
# Runs: release.yml for version bump + changelog
```

---

## 8. Documentation Plan

| Document | Purpose |
|----------|---------|
| `docs/architecture.md` | System overview, data flow diagrams, module boundaries |
| `docs/api.md` | OpenAPI 3.0 spec (generated from Zod/Hono) |
| `docs/setup.md` | Local dev: `pnpm install`, `wrangler dev`, Gmail bridge setup |
| `docs/deployment.md` | Secrets, environments, preview/prod deployment |
| `docs/contributing.md` | Code style, commit format, PR process, testing |
| `docs/adr/001-modular-monolith.md` | Why modular monolith over microservices |
| `docs/adr/002-vanilla-frontend.md` | Why no React/Vue/Svelte |
| `docs/adr/003-pnpm-turborepo.md` | Why pnpm + Turborepo |

---

## 9. Success Criteria

- [ ] Monorepo builds with `pnpm build` (all packages)
- [ ] `pnpm test` passes with >80% coverage
- [ ] `pnpm lint` and `pnpm typecheck` pass
- [ ] PR preview deployment works end-to-end
- [ ] Production deployment from main branch works
- [ ] All existing features work identically post-migration
- [ ] New contributor can run project in <10 minutes following `setup.md`
- [ ] Architecture decision records document all major choices

---

## 10. Risks & Mitigations

| Risk | Likelihood | Impact | Mitigation |
|------|------------|--------|------------|
| Migration breaks existing functionality | Medium | High | Feature parity tests, incremental migration, feature flags |
| Vite + Workers Assets integration issues | Low | Medium | Test early, use `wrangler dev` with Vite proxy |
| Shared package version drift | Low | Medium | Single version in root `package.json`, changesets for versioning |
| Solo developer bandwidth | High | Medium | Phased approach, prioritize highest-value changes first |

---

## 11. Appendix: File Mapping (Current → Target)

| Current | Target |
|---------|--------|
| `src/index.ts` | `apps/worker/src/index.ts` + `routes/*.ts` + `services/*.ts` + `repositories/*.ts` |
| `public/app.js` | `apps/web/src/main.ts` + `state/` + `api/` + `components/` |
| `public/styles.css` | `apps/web/src/styles/main.css` + `components/*.css` |
| `public/index.html` | `apps/web/index.html` |
| `schema.sql` + migrations | `apps/worker/src/db/schema.sql` + `db/migrations/*.sql` |
| `gmail-bridge/Code.gs` | `gmail-bridge/Code.gs` (unchanged, documented in setup) |
| `local-launcher/` | `local-launcher/` (unchanged, documented in setup) |
| `package.json` (root) | `package.json` (workspace root) + `apps/worker/package.json` + `apps/web/package.json` + `shared/package.json` |
| `wrangler.jsonc` | `apps/worker/wrangler.jsonc` |
| `tsconfig.json` | Root `tsconfig.json` (project references) + per-package configs |

---

**Approval:** All design sections reviewed and approved by stakeholder.  
**Next Step:** Invoke `writing-plans` skill to create detailed implementation plan.