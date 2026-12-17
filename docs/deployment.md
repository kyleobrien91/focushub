# Deployment

## Environments

Wrangler environments are declared in `apps/worker/wrangler.jsonc` (bindings are **not** inherited by envs, so each env repeats `assets`, `d1_databases`, and `vars`):

| Env | Worker name | Used by |
| --- | --- | --- |
| (top level) | `adhd-dashboard` | local `wrangler dev` default |
| `preview` | `adhd-dashboard-preview` | PR preview workflow |
| `production` | `adhd-dashboard` | merges to `main` |

## Secrets (per environment)

Set on the Cloudflare account for each Worker:

```bash
cd apps/worker
pnpm exec wrangler secret put DASHBOARD_PIN --env preview
pnpm exec wrangler secret put GMAIL_BRIDGE_URL --env preview
pnpm exec wrangler secret put GMAIL_BRIDGE_TOKEN --env preview
# repeat with --env production (or omit --env for the top-level worker)
```

GitHub Actions additionally needs repository secrets: `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`.

## Pipelines (`.github/workflows/`)

| Workflow | Trigger | What it does |
| --- | --- | --- |
| `ci.yml` | push, pull_request | lint + typecheck + test + worker/web builds (separate jobs) |
| `deploy-preview.yml` | pull_request | deploys Worker `--env preview` and Pages branch `preview-<PR#>`; comments on the PR |
| `deploy-production.yml` | push to `main` | deploys Worker `--env production` and Pages production |
| `release.yml` | push to `main` | Changesets: opens version PR or publishes + changelogs |

## Manual deployment

```bash
pnpm install
pnpm build

# Worker
pnpm --filter @focushub/worker exec wrangler deploy --env production

# Web (Cloudflare Pages)
pnpm --filter @focushub/web exec wrangler pages deploy dist --project-name focushub-web --branch production
```

Dry-run check (no deploy): `pnpm --filter @focushub/worker build` runs `wrangler deploy --dry-run`.

## Database migrations

Remote schema:

```bash
pnpm --filter @focushub/worker db:remote
```

Apply numbered migrations in order from `apps/worker/src/db/migrations/` to existing databases; use `schema.sql` for fresh databases (it is idempotent and seeds starter data).

## Rollback

Workers/Pages deployments are versioned by Cloudflare: roll back from the dashboard (Deployments → Rollback) or re-deploy the previous commit (`git checkout <sha>` + deploy workflow). Database changes must be rolled back manually with a compensating migration.
