# ADR 002: Vanilla TypeScript Frontend (No Framework)

**Date:** 2026-12-17
**Status:** Accepted
**Decision:** Build the web frontend with vanilla TypeScript + Vite, no React/Vue/Svelte.

## Context

The web client is a single-page dashboard for ADHD productivity:

- Components: tasks (Top 3, Action Items, Inbox), links, Gmail triage, books, reading schedule, focus timer, capture bar, modals, toast
- Static assets served by Cloudflare Pages / Workers Static Assets
- Solo developer, long-term maintenance priority

## Options considered

| Option | Description | Pros | Cons |
| --- | --- | --- | --- |
| **Vanilla TS + Vite** (chosen) | Custom reactive store + class-based components, Vite for HMR/bundling | Zero runtime deps (~5 KB gzipped), no framework churn, easy to understand/debug, trivial migration path if framework needed later | More boilerplate (render, events, state), manual DOM diffing, no ecosystem of UI primitives |
| React / Preact | Component-based, rich ecosystem | Familiar, component libs, devtools | ~10 KB min+gz (Preact), framework lock-in, build complexity, re-render mental model |
| Vue / Svelte | Compiler-based, good DX | Small bundle (Svelte), good reactivity | Framework lock-in, smaller hiring pool, migration risk |

## Decision

Use **vanilla TypeScript + Vite** with:

- **State**: dependency-free reactive store (`createStore` in `src/state/store.ts`) — ~50 lines, pub/sub, TypeScript inference
- **Components**: ES classes with `mount()` and `render()` (string templates via tagged template literal helper `html`)
- **CSS**: custom properties + component-scoped CSS files imported by `styles/main.css`
- **Build**: Vite (HMR, TypeScript, ESBuild minification, static asset handling)

## Consequences

### Positive

- **Tiny bundle**: ~86 KB JS (21 KB gzipped) + 9 KB CSS (2 KB gzipped)
- **Zero framework churn** — no major version migrations ever
- **Full stack TypeScript** — shared types from `@focushub/shared` used directly in components
- **Easy to read/debug** — no virtual DOM abstraction layer, plain DOM APIs
- **Framework-agnostic migration** — if React/Preact needed later, component interfaces stay the same

### Negative

- More manual work for lists/forms (hand-rolled rendering, event binding)
- No built-in accessibility primitives (must implement ARIA manually)
- No ecosystem of pre-built UI components (build or copy-paste)

## Links

- [Vite](https://vitejs.dev/)
- [Why not React for small apps](https://overreacted.io/goodbye-clean-code/)
- [Custom reactive patterns](https://github.com/preactjs/preact/issues/3221)
