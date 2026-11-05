# Phase checklists (Definition of Done)

## Phase 1 — Audit
- [ ] docs/AUDIT.md: frontend structure, pages, components, state management
- [ ] Backend framework, routes table (method, path, auth, handler), middleware
- [ ] Mongo collections, schemas (models + sample docs), indexes
- [ ] Auth flow as-is, dependencies with versions, integrations, env vars used
- [ ] Feature table: exists / partial / missing vs master prompt §4
- [ ] Bugs, ranked security issues, performance issues, deployment config
- [ ] **Approval obtained**

## Phase 2 — Target design
- [ ] ADRs: modular monolith, tokens, pagination, search, media, migration strategy
- [ ] Final schema + index plan + data-migration plan
- [ ] openapi.yaml updated for current + planned endpoints
- [ ] **Approval obtained**

## Phase 3 — Spring foundation
- [ ] Java 21 Maven project, profiles, Actuator, Springdoc
- [ ] GlobalExceptionHandler (Problem Details), traceId logging
- [ ] Mongo + Mongock, Testcontainers test green, CI green

## Phase 4 — Auth & security
- [ ] Register/login/refresh/logout/reset parity; existing bcrypt hashes verify
- [ ] Rotation + reuse detection tests, rate limits, CORS/CSRF/headers
- [ ] Role and ownership tests (401/403)

## Phase 5 — API migration (per module)
- [ ] Endpoint implemented, validated, documented
- [ ] Parity tests pass; proxy switched; Express route deprecated
- [ ] Express removed only after full parity **and approval**

## Phase 6 — Frontend integration
- [ ] Typed client from OpenAPI, refresh interceptor, query-key conventions
- [ ] Tokens and components applied; skeleton, empty and error states
- [ ] RHF + Zod forms mirroring backend rules

## Phase 7 — Hardening
- [ ] Coverage targets, E2E green, axe 0 serious issues
- [ ] Web Vitals budgets met, API p95 measured
- [ ] ZAP baseline + dependency scans clean

## Phase 8 — Docker & CI/CD
- [ ] Multi-stage images, compose, staging auto-deploy, gated prod

## Phase 9 — Monitoring
- [ ] Dashboards (latency, errors, JVM, Mongo), alerts, log retention, error tracking
- [ ] Regular slow-query review (Atlas Performance Advisor)
