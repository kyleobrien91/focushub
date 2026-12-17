# ADR 003: pnpm + Turborepo for Monorepo Management

**Date:** 2026-12-17
**Status:** Accepted
**Decision:** Use pnpm workspaces with Turborepo for the monorepo build system.

## Context

Three packages in the repo:
- `@focushub/shared` — types, constants, Zod schemas
- `@focushub/worker` — Cloudflare Worker API (Hono)
- `@focushub/web` — Vite + vanilla TS frontend

Requirements: fast installs, deterministic builds, cached incremental builds, single dev command.

## Options considered

| Option | Description | Pros | Cons |
| --- | --- | --- | --- |
| **pnpm + Turborepo** (chosen) | pnpm workspaces + Turborepo pipeline | Fast, disk-efficient installs; content-addressable caching; remote cache friendly; parallel task execution; single `pnpm dev/test/build` | One more tool (Turborepo) |
| npm workspaces + nx | npm 7+ workspaces + Nx | Similar capabilities | Larger install footprint; slower; Nx config more complex |
| Yarn workspaces + esbuild | Yarn + custom esbuild scripts | Lightweight | Manual parallelism, no caching, more maintenance |
| npm workspaces + custom scripts | npm + `concurrently` | Zero extra tools | No incremental caching; slower CI; manual dependency graph |

## Decision

Use **pnpm workspaces + Turborepo**.

### Package layout

```
focushub/
├── package.json              # root workspace scripts
├── pnpm-workspace.yaml       # packages: ["apps/*", "shared"]
├── turbo.json                # pipeline: build (dependsOn ^build), dev (persistent), test, lint, typecheck
├── apps/
│   ├── worker/               # @focushub/worker
│   └── web/                  # @focushub/web
└── shared/                   # @focushub/shared
```

### Turborepo pipeline (`turbo.json`)

```json
{
  "$schema": "https://turbo.build/schema.json",
  "pipeline": {
    "build": { "dependsOn": ["^build"], "outputs": ["dist/**", "build/**"] },
    "dev": { "cache": false, "persistent": true },
    "test": { "dependsOn": [], "outputs": ["coverage/**"] },
    "lint": { "outputs": [] },
    "typecheck": { "outputs": [] }
  }
}
```

- `build` depends on upstream `build` (shared → worker/web)
- `dev` is persistent (watch mode) and never cached
- `test`/`lint`/`typecheck` are independent and fast

## Consequences

### Positive

- **Install speed**: pnpm 9 is ~2× faster than npm, uses hardlinks (disk efficient)
- **Build caching**: Turborepo caches `dist/` by input hash; CI reuses cache across runs
- **Parallelism**: `pnpm dev` runs worker + web in parallel; `pnpm test` parallelizes across packages
- **Remote caching ready**: CI can push/pull from Turbo remote cache
- **Single commands**: `pnpm test` / `pnpm build` / `pnpm typecheck` run everywhere

### Negative

- **Extra tool**: Turborepo is one more dependency
- **Config learning curve**: `turbo.json` pipeline syntax
- **Windows symlinks**: pnpm hardlinks work fine on Windows but require Developer Mode for true symlinks (fallback: copy)

## Links

- [pnpm workspaces](https://pnpm.io/workspaces)
- [Turborepo](https://turbo.build/repo/docs)
- [pnpm vs npm benchmarks](https://pnpm.io/benchmarks)
