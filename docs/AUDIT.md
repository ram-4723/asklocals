# Implementation update

The original audit below predates the React demo. The approved starting point at 6cfbab9 was a Vite SPA with React Router, React Query, localStorage sessions and seeded conversations. No server routes or database existed. Users shared a mock ID, could impersonate authors and could access moderation locally. The new development build moves identity and permissions to Spring and stores shared data in MongoDB. See [current functionality and limitations](LOCAL.md).

# AskLocals project audit

**Audit date:** 2026-11-05  
**Scope:** The supplied `asklocals-kit.zip` and the new project folder. No application repository was supplied.

## Existing repository

There is no existing product codebase to preserve or migrate. The supplied ZIP is a planning and reference kit, not a runnable website. The project therefore starts greenfield; this audit does not claim that any proposed feature already exists.

## Materials supplied

- Product and technical brief: `ASKLOCALS_MASTER_PROMPT.md`.
- Architecture, API outline, OpenAPI skeleton, database proposal, security, design, motion, testing, deployment, and phase checklists: `docs/`.
- Original brand assets and empty-state illustrations: `assets/`.
- Reference React components and tokens: `kit/design/`.
- Reference Spring Boot and Docker files: `kit/backend-templates/`.
- The kit README says templates are references and were not compiled or run. No package manifest for a frontend application, deployed service, data dump, production Mongo indexes, authentication provider, or cloud credentials were supplied.

## Baseline inventory

| Area | Existing state | Audit result |
|---|---|---|
| Frontend | Reference components and styles only; no application shell, routes, build config, or state/API integration | Missing |
| Backend | A few Spring Boot reference files; no complete runnable API or feature modules | Missing |
| Data | Proposed MongoDB collections and indexes in `docs/database-schema.md`; no actual database/schema/data available to inspect | Missing; proposal only |
| Authentication | Reference refresh-token/security snippets; no complete register/login/reset flow or identity provider | Missing |
| Questions and answers | Product requirements and API outline only | Missing |
| Voting and nearby feed | Product requirements and schema proposals only | Missing |
| Search and duplicate suggestions | Atlas Search proposal only | Missing |
| Moderation and admin | Requirements only; no workflows or permissions implemented | Missing |
| Profiles, reputation, bookmarks, follows, notifications | Requirements and schema proposals only | Missing |
| Places and maps | Illustration and MapLibre proposal; no map integration or place dataset | Missing |
| Media uploads | S3-compatible presigned upload proposal only | Missing |
| Tests and CI | Testing strategy and a reference backend CI file; no product test suite | Missing |
| Deployment/operations | Reference Docker files and deployment notes; no configured environments, secrets, observability, or running services | Missing |

## Dependencies and configuration

The kit includes backend Maven reference templates but no frontend `package.json` or application dependency lockfile. No runtime dependency versions have been selected for the actual product. No `.env` file, credentials, database connection, mail provider, object-storage account, or map-provider key was supplied. Keep all secrets in environment configuration and provide only safe examples in `.env.example`.

## Risks to resolve during implementation

1. Location data is sensitive. Store precise coordinates only where required and return coarse public locations.
2. Account security needs complete token rotation, reuse detection, rate limits, and authorization tests; the reference snippets alone do not establish these controls.
3. User-generated questions, answers, comments, and images need validation, sanitization, reporting, moderation, and deletion paths.
4. Atlas Search, email, and S3/R2 require external services and credentials; local development must remain possible without production secrets.
5. Exact map coverage, supported account-login methods, email verification/reset behavior, and deployment host are not defined beyond the proposed kit design.

## Audit conclusion

This is a greenfield build. Implementations should be delivered in small phases against the supplied product inventory. The kit proposes React/TypeScript + Vite for the web client and a Spring Boot modular monolith backed by MongoDB for the API. These are proposals, not observed systems; approval is requested for the target design in `docs/adr/0001-target-architecture.md` before feature code begins.
