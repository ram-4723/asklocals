# Deployment

Environments: dev (local compose), staging, prod; Spring profiles `dev|staging|prod`; all config from env (see `.env.example`).

Low-cost path
- Frontend: Vercel / Cloudflare Pages / Netlify (static build, SPA fallback, immutable asset caching).
- Backend: container on Render / Fly.io / Railway / AWS App Runner / a VPS with Docker.
- DB: MongoDB Atlas (free M0 for dev; dedicated tier for prod with backups and network allowlist).
- Media: Cloudflare R2 or S3 + CloudFront.
- Redis only when needed: Upstash / Redis Cloud free tier.

CI/CD (backend-templates/.github/workflows/ci.yml)
1. PR: backend verify (Testcontainers) + frontend lint/typecheck/test/build.
2. main: build image → GHCR → deploy staging → smoke `/actuator/health`.
3. Tag `v*`: manual approval → prod.

Ops: liveness/readiness probes, graceful shutdown, JSON logs, uptime monitor, Atlas alerts, rollback = previous image tag, Mongock migrations.
