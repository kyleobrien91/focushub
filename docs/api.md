# API Reference

Base path: same origin as the web app (Vite dev proxy forwards `/api` to `http://localhost:8787`).
All responses are JSON. Request/response TypeScript contracts live in `@focushub/shared` (`src/types/api.ts`, `src/types/domain.ts`); runtime validation uses the Zod schemas in `shared/src/validation/schemas.ts`.

## Health

| Method | Path | Response |
| --- | --- | --- |
| GET | `/api/health` | `{ ok: true, timestamp: string }` |

## Auth

| Method | Path | Body | Response |
| --- | --- | --- | --- |
| GET | `/api/auth/status` | — | `{ authRequired: boolean, authenticated: boolean }` |
| POST | `/api/auth/login` | `{ pin: string }` | `{ ok: true }` · 401 `{ error: "Invalid PIN" }` |
| POST | `/api/auth/logout` | — | `{ ok: true }` |

When `DASHBOARD_PIN` is unset, auth is disabled and all endpoints are open.

## Tasks

| Method | Path | Body / Notes | Response |
| --- | --- | --- | --- |
| GET | `/api/tasks` | Latest 200, incomplete first | `{ tasks: Task[] }` |
| POST | `/api/tasks` | `{ title, bucket?, source?, source_ref? }` | `201 { task }` · 400 on empty title or Top-3 cap |
| PATCH | `/api/tasks/:id` | `{ title?, bucket?, done? }` | `{ task }` · enforces max 3 active Top-3 tasks |
| DELETE | `/api/tasks/:id` | — | `{ ok: true }` |
| POST | `/api/tasks/clear-done` | — | `{ ok: true }` |

`Task`: `{ id, title, bucket: "top3"|"inbox"|"action", source: "manual"|"gmail", source_ref, done: 0|1, created_at, completed_at }`

## Links

| Method | Path | Body / Notes | Response |
| --- | --- | --- | --- |
| GET | `/api/links` | Ordered by `sort_order`, then id | `{ links: Link[] }` |
| POST | `/api/links` | `{ label, url, kind?, icon?, category? }` (Zod URL validation; `psrun` ids are normalized to `psrun://<id>`) | `201 { link }` |
| DELETE | `/api/links/:id` | — | `{ ok: true }` |

## Gmail (via Apps Script bridge)

| Method | Path | Body / Notes | Response |
| --- | --- | --- | --- |
| GET | `/api/gmail` | Demo messages when bridge unconfigured | `{ configured, messages: GmailMessage[], error? }` |
| POST | `/api/gmail/archive` | `{ threadId }` | `{ ok: true }` · 400 missing threadId · 502 bridge failure |

## Books

| Method | Path | Body / Notes | Response |
| --- | --- | --- | --- |
| GET | `/api/books` | Auto-rotates active picks older than 30 days, tops up to Top 3 | `{ books, rotationDays: 30, libraryName, borrowBoxUrl }` |
| POST | `/api/books/:id/swap` | `{ action?: "read" \| "skip" }` (default `read`) | `{ ok: true }` (promotes next queued book) |

## Reading

| Method | Path | Body / Notes | Response |
| --- | --- | --- | --- |
| GET | `/api/reading/schedule` | Calendar via bridge; falls back gracefully | `{ calendarConnected, suggestion: ReadingSlot \| null, eventCount, note? }` |
| POST | `/api/reading/book-slot` | `{ start, end, title? }` (ISO datetimes) | `{ ok: true }` · 400 bridge unconfigured/invalid · 502 bridge failure |

`ReadingSlot`: `{ start, end, minutes, label }`.

## Errors

| Status | Meaning |
| --- | --- |
| 400 | Validation or domain rule (empty title, Top-3 cap, missing fields) |
| 401 | PIN required/invalid (`{ authRequired: true }` when unauthenticated) |
| 404 | Task/book/link not found |
| 429 | Rate limited |
| 502 | Gmail/Calendar bridge upstream failure |
