# 0012. Build-time frontend variants and environment validation

- **Status:** Accepted
- **Date:** 2026-12-23

## Context
One frontend codebase is deployed twice: **demo** (AI Sandbox, fictional data) and **personal** (AI disabled, real documents; [ADR 0003](0003-ai-disabled-in-personal.md)). The M1 review found the UI layer failed *open*:
- a missing `VITE_APP_MODE` silently produced the demo app;
- an invalid value passed the build and deployed a blank page;
- personal bundles still contained the unreachable Sandbox page and its Gemini wording;
- passing `import.meta.env` to Zod embedded every `VITE_*` variable, even unused ones;
- CI only built the default (demo) variant.

The backend layers (build tag, `403 AI_DISABLED`, egress block) still protected data. But the frontend shouldn't depend on them to hide demo-only features.

## Decision
1. **Validate env when Vite loads its config.** `src/lib/env-schema.ts` holds the rules, and `vite.config.ts` applies them before building:
   - an allowlist of `VITE_*` names;
   - names containing `KEY`, `SECRET`, `TOKEN` or `PASSWORD` are rejected;
   - production requires `VITE_APP_MODE` and an https, non-localhost `VITE_API_URL`, with no defaults;
   - development keeps convenient defaults.
2. **Read variables by name** (`import.meta.env.VITE_X`), never the whole object. In production, `env.ts` uses the build-validated values directly, so Zod and the dev defaults are not bundled.
3. **Compile-time variant flag.** Vite `define` replaces `__DEMO_BUILD__` with `true` or `false`. Demo-only code is guarded with `__DEMO_BUILD__ && mode === 'demo'` *in the module that contains it*, so the bundler deletes it from personal builds. The runtime `mode` check keeps both modes testable in one test run.
4. **Verify the output, not the source.**
   - CI builds both variants with explicit configuration and runs `scripts/check-bundle.mjs`, which checks for MSW code, localhost URLs, source maps and secret patterns, plus Sandbox/Gemini references in personal builds.
   - A self-test confirms the checker rejects the demo bundle under personal rules.
   - `scripts/check-config-guards.sh` asserts that seven misconfigurations fail the build.

## Alternatives considered
- **Runtime-only mode checks (before):** simple, but demo code ships everywhere, and a missing variable falls back silently.
- **Two separate entry points (`main.demo.tsx` / `main.personal.tsx`):** strong separation, but duplicates the app wiring. `define` achieves the same output with one guard per demo-only feature.
- **A `useIsDemo()` hook:** reads nicely, but a hook's result is a runtime value, so the bundler can't delete the guarded code in other modules. The literal must appear where the code is.

## Consequences
- Every new demo-only feature needs the `__DEMO_BUILD__` guard. If it's forgotten, CI's bundle check fails for strings it knows about (Sandbox, Gemini). Extend `PERSONAL_ONLY` in `check-bundle.mjs` when adding demo-only features with new wording.
- Every new `VITE_*` variable must be added to `ALLOWED_ENV_VARS` and to `vite-env.d.ts`. Public values whose names contain `KEY` (Supabase publishable key, Turnstile site key) need an explicit decision in M4.
- Local `vite build` now needs explicit variables. `make web-check` supplies placeholders.
- React Router uses the bare string `http://localhost` as a URL-parsing base. The bundle checker allows exactly that string and nothing else.
- From M4 the server's capabilities become the runtime authority for the mode. This ADR covers what is *shipped*; M4 covers what is *trusted*.

## Related change (amends ADR 0011's shadcn/ui row)
The shadcn CLI is no longer a project dependency. `index.css` imported `shadcn/tailwind.css`, which pulled in the whole CLI (~167 lockfile packages) for nine CSS variants. Those variants are now copied into `index.css` (MIT, attributed), and components are added with `npx shadcn@4.24.1 add <name>`. Fewer packages also means less to audit for the public bundle checks above.
