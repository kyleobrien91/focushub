# Architecture

FocusHub is a pnpm/Turborepo monorepo deployed to Cloudflare Workers (API) and Cloudflare Pages/Workers Static Assets (web).

## Packages

| Package | Path | Responsibility |
| --- | --- | --- |
| `@focushub/worker` | `apps/worker` | Cloudflare Worker API (Hono), D1 data access, Gmail Apps Script bridge client |
| `@focushub/web` | `apps/web` | Vite + vanilla TypeScript frontend, reactive stores, typed API client |
| `@focushub/shared` | `shared` | Domain/API types, constants, Zod validation schemas shared by worker and web |

## Worker layers (modular monolith)

```
HTTP request
  -> middleware (CORS, rate-limit, auth, error handling)
  -> routes/*        thin HTTP handlers: parse + validate (Zod) + delegate
  -> services/*      business logic (book rotation, reading-slot search, Gmail bridge)
  -> repositories/*  D1 SQL only
  -> Cloudflare D1
```

- **Routes** (`src/routes/`): one module per resource (`tasks`, `links`, `gmail`, `books`, `reading`, `auth`, `health`), composed in `src/index.ts`.
- **Services** (`src/services/`): pure/testable logic with no Hono dependency (`findReadingSlot`, `rotateBooks`, `GmailBridgeClient`).
- **Repositories** (`src/repositories/`): query construction and row mapping only.
- **Config** (`src/config/`): Zod-validated environment (`validateEnv`), shared constants.
- **Types**: domain types live in `@focushub/shared`; Cloudflare `Env` bindings live in `apps/worker/src/types/env.ts` (platform-specific, deliberately not in `shared`).

## Web layers

```
main.ts -> app.ts (auth check, layout mount, initial data load)
  -> components/*   vanilla TS classes with render()
  -> state/*        reactive pub/sub stores (tasks, links, books, gmail, reading, ui)
  -> api/client.ts  typed fetch wrapper + Zod request validation
  -> Worker API
```

- No UI framework. Components are classes that render HTML strings and bind events.
- Stores are dependency-free observables (`createStore` in `state/store.ts`).
- Styling: CSS custom properties (`styles/variables.css`) + per-component CSS files imported by `styles/main.css`.

## Data flow (examples)

1. **Task created**: CaptureBar -> `api.tasks.create` (Zod-validated) -> `POST /api/tasks` -> route checks Top-3 cap via `TasksRepository.countActiveTop3` -> insert -> store updated -> lists re-render.
2. **Gmail triage**: Worker proxies the Google Apps Script bridge (`GmailBridgeClient`); demo messages are returned when the bridge is unconfigured. "+ Action" converts a message to a `tasks` row with `source=gmail`.
3. **Reading slot**: `GET /api/reading/schedule` fetches today's calendar via the bridge, then `findReadingSlot` (pure) scans for a >=20 min gap (25 min ideal, ends 22:30).

## External integrations

- **Cloudflare D1** (`adhd-dashboard-db`): tasks, links, books tables. Schema in `apps/worker/src/db/schema.sql`, migrations in `apps/worker/src/db/migrations/`.
- **Google Apps Script bridge** (`gmail-bridge/Code.gs`): Gmail search/archive and Calendar read/book. Authenticated with a shared `GMAIL_BRIDGE_TOKEN`.
- **Local PowerShell launcher** (`local-launcher/`): `psrun://` protocol handler runs allow-listed scripts from `scripts.json`.
- **BorrowBox** (Southwark Libraries): no public API; the UI links out and copies titles to the clipboard.

## Security notes

- Optional PIN auth: when `DASHBOARD_PIN` is set, data endpoints require a session cookie (SHA-256 of `adhd-dash:<pin>`, HttpOnly/Secure/SameSite=Lax, 30 days).
- Secrets (`DASHBOARD_PIN`, `GMAIL_BRIDGE_URL`, `GMAIL_BRIDGE_TOKEN`) are set with `wrangler secret put`; never commit real values.
