# 0011. Frontend toolchain versions

- **Status:** Accepted
- **Date:** 2026-12-22

## Context
M1 scaffolds the React app. Several tools had recent major releases with incompatible peer ranges (checked on the npm registry, 22 Dec 2026).

## Decision

| Tool | Version | Why |
|---|---|---|
| React / React DOM | 19.3 | current stable |
| Vite | 8.4 (Rolldown bundler) | current stable |
| React Router | 8.5, data mode (`createBrowserRouter`), `RouterProvider` from `react-router/dom` | current stable; v8 removed `react-router-dom` |
| **TypeScript** | **6.0.3**, not 7.x | typescript-eslint (type-aware linting) supports `<6.1`. TS 7 is the native-compiler rewrite; type-aware lint catches more bugs than a faster compiler saves time. Revisit when typescript-eslint supports 7. |
| **ESLint** | **10.17** | ESLint 9 is end-of-life. `eslint-plugin-jsx-a11y` declares peer `eslint ≤ 9`, so an npm `overrides` entry lets it use ESLint 10; verified that its rules still fire (alt-text, anchor-is-valid, click-events-have-key-events, …). |
| Vitest | 5.1 + jsdom 31 + Testing Library | current stable; jest-dom via `@testing-library/jest-dom/vitest` |
| MSW | 3.0, `msw/vite` plugin in `worker-only` mode, dev server only | stable `setupWorker`/`setupServer` APIs; no worker file committed; never in production builds |
| Tailwind CSS | 4.3 via `@tailwindcss/vite` | CSS-first config, no `tailwind.config.js` |
| shadcn/ui | CLI 4.24, Radix base, "nova" preset (Lucide icons, Geist font self-hosted via Fontsource) | components are owned code in `src/components/ui` |
| `cn` | 0.5.2 | published by shadcn (repo `shadcn-ui/cn`); generated components import it directly; replaces clsx + tailwind-merge |
| Node | 26 LTS via nvm (side by side) | jsdom 31 rejects Node 25 (EOL); the system/Homebrew Node is untouched |

All versions are pinned exactly (`save-exact`), with a committed lockfile. npm's install-script gate is kept on; `fsevents` (optional prebuilt binary) is explicitly denied.

## Consequences
- Two deliberate deviations from "latest" (TypeScript 6, jsx-a11y override) to re-check periodically.
- On the corporate network, npm needs `NODE_OPTIONS=--use-system-ca` (documented in development.md).
