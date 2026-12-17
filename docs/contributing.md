# Contributing

Thanks for improving FocusHub! This document explains how to propose changes, write code, and get it merged.

## Quick start

1. Fork & clone the repo
2. `pnpm install` (Node >= 20, pnpm 9 via Corepack)
3. Create a feature branch: `git checkout -b feat/your-feature`
4. Make changes, run tests & typecheck
5. Commit with a Conventional Commit message
6. Open a PR against `main`

## Development loop

```bash
# All packages
pnpm dev          # Turborepo runs worker dev + web dev (parallel)
pnpm test         # All unit/integration/E2E tests
pnpm typecheck    # tsc --noEmit on all packages
pnpm lint         # ESLint
pnpm format       # Prettier --write

# Scoped (single package)
pnpm --filter @focushub/worker dev
pnpm --filter @focushub/web dev
pnpm --filter @focushub/shared test
```

## Code standards

- **TypeScript strict mode** — `tsc --noEmit` must pass
- **ESLint + Prettier** — run `pnpm lint && pnpm format`
- **Conventional Commits** — `feat:`, `fix:`, `chore:`, `docs:`, `refactor:`, `test:`
- **TDD** — write a failing test first, then the minimal code to pass, then refactor
- **No test-after** — a test that has never been red is not a test
- **YAGNI** — no speculative features, no dead code
- **Modules are small** — >400 lines is a smell; split by responsibility

## Testing policy

- **Unit/Integration**: Vitest + Miniflare (worker), Vitest + JSDOM (web)
- **E2E**: Playwright for critical user flows (auth, task CRUD, timer)
- **Coverage target**: 80% lines / 70% branches / 80% functions
- **A test that passes on first run has not been shown to have teeth** — mutate the implementation to make it fail, confirm it does, then revert
- Tests must be deterministic; mock external services (Gmail bridge, Calendar) with MSW

## Pull request checklist

- [ ] All CI jobs pass (lint, typecheck, test, build-worker, build-web)
- [ ] Conventional Commit messages on every commit
- [ ] No `any` unless explicitly justified
- [ ] New code has tests; changed behavior has regression tests
- [ ] Documentation updated (README, setup.md, api.md, architecture.md if relevant)
- [ ] No unrelated refactoring — keep the PR focused

## Code review etiquette

- **Verify, don't assume** — if a suggestion seems wrong, ask for clarification or show a counter-example
- **Technical rigor** — not performative agreement
- **Small PRs** — easier to review, less conflict, faster merge

## Issue templates

Use the GitHub templates (bug_report.md, feature_request.md). Include:

- Repro steps / expected behavior
- Environment (OS, Node, pnpm, browser)
- Screenshots or logs when helpful

## Releasing

Releases are automated via Changesets on push to `main`:

1. `pnpm changeset` to create a changeset entry
2. On merge to `main`, the `release.yml` workflow opens a version PR or publishes
3. Changelogs and tags are generated automatically

## Questions?

Open a GitHub Discussion or ping the maintainers in the PR.
