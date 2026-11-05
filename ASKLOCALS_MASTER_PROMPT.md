# AskLocals — Master Project Context & Technical Specification (Enhanced v2)

> Paste this into Codex (or keep it in the repo as `docs/MASTER_PROMPT.md`) together with `AGENTS.md`.
> Everything marked **[PROPOSED — confirm against audit]** is a suggestion, NOT an existing feature.

## 0. Non-negotiable rules (kept from the original)
1. Audit the existing repository before writing code. Never invent existing features.
2. Never assume a database schema without inspecting it (models, real collections, sample docs, indexes).
3. Never blindly rewrite. Preserve working functionality. Migrate incrementally.
4. No unnecessary dependencies, no over-engineering (no Kafka/K8s/microservices without real need).
5. Explain architectural changes and **wait for approval** before major changes.
6. Never hardcode or commit secrets. Use env vars + `.env.example`. Never print secrets in logs.
7. Verify real results (build, tests, run) before claiming success. Never fabricate output.
8. Do not delete the Express backend until the Spring Boot equivalent is built, tested and verified (parity tests).
9. Follow established conventions; document decisions (ADRs).

## 1. Project identity
AskLocals connects people with local knowledge: ask questions about a place, get answers from people who know it, discover and share local information. Production quality, scalable, secure.

## 2. Target stack
**Frontend:** React 18+, TypeScript (strict), Vite, Tailwind CSS, React Router, TanStack Query, React Hook Form + Zod, Axios (single configured client with refresh interceptor), Lucide React, **Motion (Framer Motion)** for animation, route-level meta for SEO. Incremental JS→TS migration (`allowJs` first).
**Backend:** Java 21 LTS, Spring Boot 3.x, Spring Web, Spring Security (OAuth2 Resource Server JWT), Spring Data MongoDB, Jakarta Validation, Actuator + Micrometer, Springdoc OpenAPI, Maven, Testcontainers, Bucket4j (rate limiting), Mongock (migrations/indexes).
**Data:** MongoDB Atlas (2dsphere geo indexes, Atlas Search for full-text/autocomplete). Redis only when justified (distributed rate-limit buckets, hot feed cache, multi-instance pub/sub).
**Media:** S3-compatible (AWS S3 / Cloudflare R2) with **pre-signed upload URLs**, CDN delivery, server-side type/size/magic-byte validation, EXIF GPS stripping, async thumbnails.
**Real-time:** only if notifications/live features are confirmed → start with polling or SSE; WebSocket+STOMP later; Redis Pub/Sub only with >1 instance.

## 3. Architecture
Modular monolith, package-by-feature (`auth`, `user`, `question`, `answer`, `vote`, `location/place`, `search`, `moderation`, `notification`, `media`, `admin`, `common`). Each module: `api` (controllers + DTOs), `application` (services/use cases), `domain` (documents, rules), `infra` (repositories, adapters). Modules talk through service interfaces or Spring application events, never via another module's repository. Optionally verify boundaries with Spring Modulith. See `docs/architecture.md`.

## 4. Product feature inventory [PROPOSED — confirm against audit]
| Area | Features | Priority |
|---|---|---|
| Accounts | Sign up/in, email verification, password reset, profile (bio, home area, languages, avatar) | P0 |
| Questions | Ask with title/body/tags/location (place or point+radius), edit, close, accept answer | P0 |
| Answers | Answer, edit, comments (1 level), accept | P0 |
| Voting | Up/down votes on Q&A, one vote per user, idempotent toggle, optimistic UI | P0 |
| Local feed | Nearby questions via `$geoNear`/2dsphere; filters: topic, unanswered, recent, top | P0 |
| Moderation | Report content, moderator queue, soft-delete, rate limits, spam/profanity checks, audit log | P0 |
| Search | Full-text + autocomplete via Atlas Search; duplicate-question suggestions; fallback text index | P1 |
| Verified locals | "Local to X" badge (admin review, residency proof, or answer history in area) | P1 |
| Reputation & badges | Points for accepted/upvoted answers; badges; privileges unlocked by reputation | P1 |
| Bookmarks / follow | Save questions; follow places, tags, users | P1 |
| Notifications | In-app (answer on your Q, accepted, mention, followed place), email digest | P1 |
| Admin | Users, roles, reports, basic metrics | P1 |
| Places | City/neighbourhood pages aggregating top Q&A and local experts | P2 |
| Media | Images on questions/answers | P2 |
| PWA | Installable, offline shell, optional web push | P3 |
The audit must mark each row **exists / partial / missing**.

## 5. Data model (proposed — reconcile with actual collections)
See `docs/database-schema.md`. Collections: `users`, `refresh_tokens`, `questions`, `answers`, `comments`, `votes`, `places`, `tags`, `bookmarks`, `follows`, `notifications`, `reports`, `audit_logs`, `media`. GeoJSON `Point` + `2dsphere`; denormalized counters (`answerCount`, `score`) updated atomically with `$inc`; `@Version` optimistic locking for editable docs; indexes created by versioned migrations, not auto-index in prod.

## 6. API conventions
- Base `/api/v1`, JSON, plural nouns, camelCase fields.
- Errors: **Problem Details (RFC 9457, successor of RFC 7807)**, `application/problem+json`: `type,title,status,detail,instance,traceId,errors[]`.
- Pagination: **cursor-based** for feeds (`?cursor=&limit=` → `{items,nextCursor}`); offset only for admin tables. Max limit 50.
- `Idempotency-Key` header supported on create endpoints.
- DTOs (Java records) only — never expose documents. Validation with Jakarta annotations mirrored by Zod on the frontend.
- OpenAPI from Springdoc; frontend types generated (`openapi-typescript`). Skeleton: `docs/openapi.yaml`.

## 7. Security design (full: `docs/security.md`)
- Access JWT 15 min, kept **in memory** on the client, sent as `Authorization: Bearer`.
- Refresh token: opaque random 256-bit, **stored hashed**, `HttpOnly; Secure; SameSite=Strict` cookie scoped to `/api/v1/auth`, **rotated on every use with reuse detection** (revoke the token family).
- BCrypt cost 12 (via DelegatingPasswordEncoder for future upgrades). Existing Node bcrypt hashes (`$2a/$2b`) are compatible.
- Roles USER < MODERATOR < ADMIN + ownership checks in services; reputation-gated privileges.
- Bucket4j rate limits (login, register, ask, answer, vote, report); Redis-backed when multi-instance; 429 Problem + `Retry-After`.
- CORS allowlist, CSRF strategy for cookie endpoints, security headers (CSP, HSTS, nosniff, Referrer-Policy), sanitized Markdown (DOMPurify / OWASP Java HTML Sanitizer), no user-supplied operators in Mongo queries, no user enumeration, dependency scanning (Dependabot, CodeQL), privacy (coarse location display, export/delete — DPDP Act/GDPR readiness).

## 8. Design system & UX (full: `docs/design-system.md`, tokens in `design/`)
Warm, trustworthy, map-inspired. Teal `#0F766E` primary, coral `#F97362` accent, stone neutrals, light + dark themes via CSS variables. Plus Jakarta Sans (display) + Inter (UI). 4px spacing grid, radii 8–24px, soft teal-tinted shadows.
Signature UX: location chip ("Asking about: Indiranagar, Bengaluru"), 3-step ask flow (Where → What → Details) with live duplicate suggestions, verified-local badges, answer quality cues, optimistic voting, skeletons not spinners, illustrated empty states with a CTA, command-palette search (Ctrl/⌘K), mobile bottom nav, map preview (MapLibre + free tiles, lazy-loaded).

## 9. Motion (full: `docs/motion-spec.md`)
Motion library; 150/240/400ms; springs for feedback; layout animations for lists; shared-element card → detail; animate only transform/opacity; **always respect `prefers-reduced-motion`**; never block input; `LazyMotion` to cut bundle size.

## 10. Quality bars
- **Core Web Vitals (p75 mobile):** LCP < 2.5s, INP < 200ms, CLS < 0.1. Initial JS < ~170KB gzip; route code-splitting; AVIF/WebP with `srcset`; feed API p95 < 300ms.
- **Accessibility:** WCAG 2.2 AA — full keyboard, visible focus, 4.5:1 contrast, target size ≥ 24px, labelled controls, live regions for async updates, axe checks in CI.
- **i18n-ready:** strings via i18next, `Intl` for dates/numbers, logical CSS properties (RTL-safe). English first; Hindi and regional languages later.
- **SEO:** public question pages with unique title/description, canonical `/q/{id}/{slug}`, `QAPage` JSON-LD, sitemap, robots. Consider prerendering/SSR of public pages if organic search matters.
- **PWA (optional):** `vite-plugin-pwa`, offline shell, install prompt.

## 11. Testing, deployment, observability
`docs/testing-strategy.md`, `docs/deployment.md`. JUnit 5 + Testcontainers, MockMvc incl. security cases, parity tests vs Express, Vitest + Testing Library + MSW, Playwright E2E, Lighthouse CI. Multi-stage Docker, docker-compose, GitHub Actions. Actuator health/readiness, Micrometer/Prometheus, structured JSON logs with traceId, optional Sentry.

## 12. Phases & Definition of Done (checklists: `docs/phase-checklists.md`)
1. Audit & documentation → `docs/AUDIT.md`. **Stop for approval.**
2. Target architecture & DB design → ADRs in `docs/adr/`. **Stop for approval.**
3. Spring Boot foundation (health, OpenAPI, Problem Details, CI green).
4. Authentication & security (parity + existing users keep working).
5. Migrate APIs module by module (strangler proxy, parity tests).
6. React frontend integration (typed client, TanStack Query, design system).
7. Testing, performance and security hardening.
8. Docker deployment and CI/CD.
9. Production monitoring and optimization.

## 13. Codex working instructions
- Read `AGENTS.md` first. Small PRs (≈ <400 changed lines), one concern each, Conventional Commits.
- Before each task: plan + files to touch. After: run backend `./mvnw verify` and frontend `npm run lint && npm run typecheck && npm test && npm run build`; quote real results.
- Update docs/ADRs when architecture changes; keep `CHANGELOG.md`.
- Ask when requirements are ambiguous instead of guessing.

## 14. Final objective
A genuinely useful, secure, fast, accessible, well-tested, deployment-ready local-knowledge platform. Technology serves the product.
