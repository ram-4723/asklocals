# AGENTS.md — instructions for Codex / AI agents

## Read first
`ASKLOCALS_MASTER_PROMPT.md`, then `docs/`. If `docs/AUDIT.md` does not exist, your first task is the audit (Phase 1). Do not write feature code before the audit is approved.

## Rules
- Never invent existing features or schemas — inspect code and data.
- Small PRs, one concern. State the plan first; wait for approval on architectural changes.
- No secrets in code, tests, logs or commits. Use `.env` (gitignored) + `.env.example`.
- Do not remove the Express backend until Spring parity is tested and approved.
- No new dependency without a one-line justification in the PR.
- Never claim success without running the commands below and quoting results.

## Commands
Backend (`/backend`): `./mvnw -q verify` · run: `./mvnw spring-boot:run -Dspring-boot.run.profiles=dev`
Frontend (`/frontend`): `npm ci && npm run lint && npm run typecheck && npm test && npm run build`
Local stack: `docker compose up -d mongo` (add `--profile redis` only when needed)

## Conventions
- Java: package-by-feature, constructor injection, records for DTOs, domain exceptions mapped by `GlobalExceptionHandler` to Problem Details.
- TS: strict, no `any`, API types generated from OpenAPI, server state only in TanStack Query, forms with RHF + Zod.
- UI: tokens from `design/tokens.css`; respect `prefers-reduced-motion`; every interactive element keyboard-accessible with visible focus.
- Commits: Conventional Commits (`feat(question): ...`).

## Done means
Tests added/updated and green, lint/typecheck clean, docs updated, no console errors, a11y checked for UI changes.
