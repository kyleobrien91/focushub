# FocusHub

An ADHD Personal Dashboard built on Cloudflare Workers, D1, and a lightweight TypeScript frontend.

## Tech Stack

- **Monorepo**: pnpm workspaces + Turborepo
- **Backend**: Cloudflare Workers (Hono)
- **Frontend**: Vite + vanilla TypeScript + CSS
- **Shared**: `@focushub/shared` (TypeScript domain/API types, constants, Zod validation schemas)
- **Database**: Cloudflare D1 (SQLite)
- **Auth**: Optional PIN session cookie (`adhd_dash_session`) when `DASHBOARD_PIN` is set
- **Integrations**: Google Apps Script bridge (`gmail-bridge/Code.gs`) for Gmail & Calendar, plus `psrun://` local PowerShell launcher (`local-launcher/`)

## Project Structure

```text
focushub/
├── apps/
│   ├── worker/         # Cloudflare Worker API (Hono + D1)
│   └── web/            # Vite + vanilla TypeScript frontend
├── shared/             # @focushub/shared (types, constants, Zod schemas)
├── docs/               # Architecture, API, setup, deployment, and ADRs
├── gmail-bridge/       # Google Apps Script bridge for Gmail & Calendar
├── local-launcher/     # Local PowerShell psrun:// protocol handler
├── turbo.json          # Turborepo pipeline config
├── pnpm-workspace.yaml
└── package.json        # Root workspace
```

## Getting Started

See [docs/setup.md](docs/setup.md) for full local setup, D1 migrations, and Apps Script bridge configuration.

### Prerequisites

- Node.js >= 20
- pnpm >= 9

### Installation

```bash
pnpm install
```

### Development

```bash
pnpm dev
```

Or run a single workspace:

```bash
pnpm --filter @focushub/worker dev
pnpm --filter @focushub/web dev
```

### Build, Test, Lint, & Typecheck

```bash
pnpm build
pnpm test
pnpm lint
pnpm typecheck
```

### Formatting

```bash
pnpm format
```

## Deployment

See [docs/deployment.md](docs/deployment.md) for Cloudflare Workers secrets, environments (`preview` / `production`), and GitHub Actions CI/CD.

```bash
pnpm --filter @focushub/worker deploy
```

## Git Hooks

This project uses Husky for git hooks:

- **pre-commit**: Runs `lint-staged` (Prettier + ESLint)
- **commit-msg**: Validates commit messages with `commitlint` (Conventional Commits)

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Run `pnpm lint`, `pnpm typecheck`, `pnpm test`
5. Submit a PR

## License

[MIT](LICENSE)

## TODO

- Implement CI/CD builds on more generous CI providers (automatic GitHub Actions triggers are currently disabled).
