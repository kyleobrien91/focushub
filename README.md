# FocusHub

An ADHD Personal Dashboard built with modern tooling.

## Tech Stack

- **Monorepo**: pnpm workspaces + Turborepo
- **Backend**: Cloudflare Workers (Hono)
- **Frontend**: Astro + React
- **Shared**: TypeScript packages for types, utilities, and UI components
- **Database**: Cloudflare D1 (SQLite)
- **Auth**: Cloudflare Access / Custom JWT

## Project Structure

```
focushub/
├── apps/
│   ├── worker/     # Cloudflare Worker API
│   └── web/        # Astro frontend
├── shared/         # Shared TypeScript packages
│   ├── types/
│   ├── utils/
│   └── ui/
├── tools/          # Build tools, scripts
├── turbo.json      # Turborepo config
├── pnpm-workspace.yaml
└── package.json    # Root workspace
```

## Getting Started

### Prerequisites

- Node.js >= 20
- pnpm >= 9

### Installation

```bash
pnpm install
```

### Development

```bash
# Run all apps in dev mode
pnpm dev

# Run specific app
pnpm --filter @focushub/worker dev
pnpm --filter @focushub/web dev
```

### Build

```bash
pnpm build
```

### Testing

```bash
pnpm test
```

### Linting & Type Checking

```bash
pnpm lint
pnpm typecheck
```

### Formatting

```bash
pnpm format
```

## Deployment

### Worker (API)

```bash
pnpm --filter @focushub/worker deploy
```

### Web (Frontend)

```bash
pnpm --filter @focushub/web deploy
```

## Git Hooks

This project uses Husky for git hooks:

- **pre-commit**: Runs lint-staged (Prettier + ESLint)
- **commit-msg**: Validates commit messages with commitlint (Conventional Commits)

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Run `pnpm lint`, `pnpm typecheck`, `pnpm test`
5. Submit a PR

## License

MIT