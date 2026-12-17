# ADR 001: Modular Monolith over Microservices

**Date:** 2026-12-17
**Status:** Accepted
**Decision:** Use a modular monolith (pnpm workspaces + Turborepo) instead of microservices.

## Context

FocusHub is a single-developer ADHD productivity dashboard with:

- Cloudflare Worker API (Hono)
- Static web frontend (Vite + vanilla TS)
- Shared types/constants/validation (Zod)
- Cloudflare D1 database (SQLite)
- External Google Apps Script bridge for Gmail/Calendar
- Local PowerShell launcher (`psrun://` protocol)

Team size: solo developer. Deployment target: Cloudflare Workers + Pages.

## Options considered

| Option | Description | Pros | Cons |
| --- | --- | --- | --- |
| **Modular monolith** (chosen) | Single repo, pnpm workspaces, three packages (`shared`, `apps/worker`, `apps/web`) | Simple deploy, atomic commits, easy refactoring, single deploy pipeline, shared types at compile time, no network latency between components | All deploys together; one CI pipeline |
| Microservices (separate repos) | Separate Worker API repo, Web repo, Shared package registry | Independent deploy/scale, team ownership | Overkill for solo dev; versioning/shared types overhead; network latency; separate CI/CD; deployment complexity |

## Decision

Use a **modular monolith** with pnpm workspaces + Turborepo.

- Worker (`@focushub/worker`) and Web (`@focushub/web`) are separate deployable packages
- `@focushub/shared` provides compile-time type safety between them
- Turborepo caches builds, parallelizes tasks, only rebuilds affected packages
- Single `pnpm install`, single `pnpm dev`, single `pnpm test`

## Consequences

### Positive

- Zero network hops between API and shared types
- Atomic cross-package refactoring (single commit)
- Single CI pipeline, single deploy on `main`
- Solo developer velocity optimized

### Negative

- All packages deploy together (mitigated: cheap Cloudflare deploys, Turborepo caching)
- Cannot scale components independently (not a current need)

## Links

- [pnpm workspaces](https://pnpm.io/workspaces)
- [Turborepo](https://turbo.build/repo)
- [Modular monolith vs microservices](https://martinfowler.com/articles/modular-monoliths.html)
