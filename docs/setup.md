# Setup & Local Development

## Prerequisites

- Node.js >= 20
- pnpm 9 (via Corepack: `corepack enable`)
- Cloudflare account + Wrangler auth (`pnpm --filter @focushub/worker exec wrangler login`) for remote D1/secrets

## Install

```bash
pnpm install
```

## Workspace scripts

```bash
pnpm dev          # run all packages' dev scripts (Turborepo)
pnpm build        # build shared, worker (dry-run deploy), web (Vite)
pnpm test         # Vitest in shared/worker/web
pnpm typecheck    # tsc --noEmit per package
pnpm lint         # ESLint per package
pnpm format       # Prettier write
```

Package-scoped: `pnpm --filter @focushub/worker dev`, `pnpm --filter @focushub/web dev`, etc.

## Local database (D1)

```bash
# Create/seed the local D1 database from the consolidated schema
pnpm --filter @focushub/worker db:local
```

`db:local` runs `apps/worker/src/db/schema.sql` (tables + idempotent seed links/books). Numbered migrations live in `apps/worker/src/db/migrations/` for incremental changes.

## Run locally

Terminal 1 — Worker API (port 8787):

```bash
pnpm --filter @focushub/worker dev
```

Terminal 2 — Web (port 5173, proxies `/api` to the worker):

```bash
pnpm --filter @focushub/web dev
```

Open http://localhost:5173.

Environment variables for the worker are declared in `apps/worker/.env.example` (copy to `.dev.vars` for `wrangler dev`):

| Variable | Required | Purpose |
| --- | --- | --- |
| `DASHBOARD_PIN` | optional | Enables PIN lock; unset = open dashboard |
| `GMAIL_BRIDGE_URL` | optional | Deployed Apps Script Web App URL |
| `GMAIL_BRIDGE_TOKEN` | optional¹ | Shared secret with the bridge (¹ required if the bridge URL is set) |

## Gmail / Calendar bridge (optional)

1. Open https://script.google.com, create a project, paste `gmail-bridge/Code.gs`.
2. Set a random secret in `BRIDGE_TOKEN` inside `Code.gs`.
3. Deploy → New deployment → Web app (Execute as: *Me*, Who has access: *Anyone*).
4. Store the URL/token as Worker secrets:

```bash
cd apps/worker
pnpm exec wrangler secret put GMAIL_BRIDGE_URL
pnpm exec wrangler secret put GMAIL_BRIDGE_TOKEN
```

Without the bridge the dashboard still runs: Gmail shows demo messages and the reading nudge uses an empty-day schedule.

## Local PowerShell launcher (`psrun://`)

Links with kind `psrun` point at `psrun://<script-id>`. Register the handler once (see `local-launcher/Install-PsRunHandler.ps1`), then allow-list scripts in `local-launcher/scripts.json` (id → script path, `pauseAfterRun`). The bundled `examples/Sample-Script.ps1` is a safe smoke test.

## Git hooks

Husky is installed by `pnpm install` (`prepare` script):

- **pre-commit**: lint-staged (Prettier) on staged files
- **commit-msg**: commitlint — Conventional Commits enforced, e.g. `feat: add reading timer`, `fix: correct book rotation date parse`
