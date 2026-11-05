# ADR 0001: Greenfield target architecture

- **Status:** Proposed; awaiting user approval
- **Date:** 2026-11-05

## Context

The supplied kit describes a new local-knowledge Q&A platform but contains no existing application, production database, or live service to audit. The product needs a responsive website, secured API, geographic question discovery, moderation, and a path to deployment without committing service credentials.

## Proposal

1. Build a strict TypeScript React + Vite frontend. Use React Router for routes, TanStack Query for server data, React Hook Form + Zod for validated forms, Axios for the API client, Lucide for icons, and Motion for restrained interaction feedback. Keep access tokens in memory and never in local storage.
2. Build a Java 21 / Spring Boot modular monolith, organized by feature (`auth`, `user`, `question`, `answer`, `vote`, `place`, `search`, `moderation`, `notification`, `media`, `admin`). Use DTOs, Jakarta validation, Problem Details errors, OpenAPI, and service-level ownership checks.
3. Use MongoDB with versioned index/migration setup. Use GeoJSON and a 2dsphere index for nearby discovery. Use ordinary text search locally at first and make Atlas Search an optional production capability.
4. Use local Docker Compose for MongoDB; do not require Redis for a single instance. Keep email, object storage, and production map services behind environment configuration and provide local/demo substitutes that do not expose secrets.
5. Deliver in vertical slices: runnable shell and design system; local feed and question detail; accounts and authoring; answers/voting; nearby search; moderation; then notifications, media, deployment, and hardening.

## Consequences

- The project has a clear local development path and one deployable API service.
- Production auth, email, S3/R2, Atlas Search, and hosting require user-owned service accounts and credentials; they cannot be claimed as operational until configured and verified.
- Geo-search and media work will have local implementations or explicit disabled states until provider credentials are supplied.
- This is a new application, so no Express migration or data migration is needed. The kit’s Express-to-Spring strangler guidance does not apply to the supplied materials.

## Approval requested

Approve or revise this architecture and delivery sequence before feature implementation, as required by the supplied `AGENTS.md` and master project brief.
