# Learning checklist

Tick a concept when you can **explain it in an interview without notes** and point to where it's used in this codebase.

## TypeScript
- [ ] Structural typing; `type` vs `interface` *(M1)*
- [ ] Union types, literal types, discriminated unions, exhaustive `switch` with `never` *(M1/M6)*
- [ ] `unknown` vs `any`; type narrowing and type guards *(M2)*
- [ ] Generics (typed fetch client, `useQuery<T>`) *(M6)*
- [ ] Utility types: `Partial`, `Pick`, `Omit`, `Record` *(M6)*
- [ ] Types generated from OpenAPI vs runtime validation with Zod (`z.infer`) *(M2/M6)*
- [ ] `strict` mode flags and why they matter *(M1)*

## React fundamentals
- [ ] Components, props, children, composition over inheritance *(M1)*
- [ ] JSX rules, keys in lists *(M1)*
- [ ] `useState`, derived state (don't store what you can compute) *(M6)*
- [ ] `useEffect`: synchronising with external systems, cleanup, why most data fetching shouldn't use it *(M4)*
- [ ] `useRef` (DOM refs, file inputs, camera) *(M8)*
- [ ] Context + custom hooks (`useSession`) *(M4)*
- [ ] Controlled vs uncontrolled inputs *(M6)*
- [ ] Rendering behaviour, memoisation (`useMemo`, `useCallback`, `memo`): when *not* to use them *(M7)*
- [ ] Error boundaries and Suspense with lazy routes *(M1/M7)*

## App architecture
- [ ] Feature-based folder structure and dependency rules *(M1)*
- [ ] Routing: nested layouts, route guards, code splitting *(M1/M4)*
- [ ] Server state vs client state *(M6)*
- [ ] TanStack Query: query keys, caching, stale time, invalidation, mutations, optimistic updates, polling *(M6/M9)*
- [ ] Forms: React Hook Form + Zod resolver, field arrays *(M6/M10)*
- [ ] Typed API client and Problem-Details error handling *(M6)*
- [ ] Capability-driven UI (server tells UI what's allowed) *(M4)*
- [ ] Accessibility: semantics, labels, focus management, keyboard *(M1→)*
  - [ ] SPA route changes: page titles and moving focus to the new `<h1>` *(M1)*
- [ ] Build-time configuration: what `import.meta.env` really is, why VITE_* values are public, validating env at build time *(M1)*
- [ ] Compile-time constants (`define`) and dead-code elimination: shipping different code per build variant *(M1)*
- [ ] Verifying build output (bundle inspection) instead of trusting source code *(M1)*
- [ ] Error handling in production: React `onCaughtError`/`onUncaughtError`, React Router `onError`, not logging sensitive data *(M1)*
- [ ] Styling system: Tailwind tokens, shadcn/ui ownership model, dark mode *(M1)*
- [ ] PWA: manifest, service worker, caching strategies, share target *(M18)*

## Testing (frontend)
- [ ] Vitest + React Testing Library: test behaviour, not implementation *(M1)*
- [ ] MSW for API mocking in dev and tests *(M1/M6)*
- [ ] Playwright E2E basics *(M18)*

## Backend & platform (Go already known; focus on the new parts)
- [ ] JWT verification with JWKS; authN vs authZ *(M4)*
- [ ] User isolation patterns; why 404 beats 403 for foreign IDs *(M5)*
- [ ] Postgres job queue: `SKIP LOCKED`, leases, idempotency *(M9)*
- [ ] Postgres full-text search: `tsvector`, `websearch_to_tsquery`, ranking *(M15)*
- [ ] Build tags as a security boundary *(M2)*
- [ ] Egress control, SSRF defence *(M2/M17)*
- [ ] Streaming ZIP export/import, checksums, restore testing *(M18)*

## AI engineering
- [ ] LLM API basics: tokens, context window, temperature, rate limits, quotas *(M11)*
- [ ] Multimodal document input (PDF/image), page slicing for cost control *(M11)*
- [ ] Structured output with JSON Schema, and why you still validate *(M11)*
- [ ] Prompt design and prompt versioning *(M11)*
- [ ] Grounding: evidence quotes verified in code *(M11)*
- [ ] Confidence: combining model, heuristic and validation signals; "unknown" class *(M11)*
- [ ] Provider abstraction, typed errors, retry vs stop *(M11)*
- [ ] Caching and precomputation to save quota *(M13)*
- [ ] RAG: chunking, retrieval, context assembly, citation enforcement *(M15/M16)*
- [ ] Why FTS before embeddings; when vectors would be justified *(M15)*
- [ ] Prompt injection: threat model and architectural defences *(M11/M16)*
- [ ] Evaluation: golden sets, metrics, regression tracking *(M11→)*

## Deployment & operations
- [ ] Environment configuration and secrets management *(M0/M2)*
- [ ] CI with GitHub Actions *(M0)*
- [ ] Cloudflare Pages deploys, env-specific builds *(M19)*
- [ ] Render free tier: sleep, cold starts, hour budget *(M2/M19)*
- [ ] Supabase: projects, auth providers, storage policies, pausing *(M3/M19)*
