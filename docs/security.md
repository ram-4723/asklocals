# Security design

## Tokens
- Access: JWT (HS256 with ≥256-bit secret from env, or RS256 key pair), TTL 15 min, claims `sub, roles, iat, exp, jti`. Client keeps it in memory only (never localStorage).
- Refresh: 256-bit random, store SHA-256 hash in `refresh_tokens`; cookie `al_rt; HttpOnly; Secure; SameSite=Strict; Path=/api/v1/auth; Max-Age=30d`.
- Rotation: every `/auth/refresh` revokes the old token and issues a new one in the same `familyId`. A revoked token presented again = reuse → revoke the whole family, force re-login, write audit log.
- Silent refresh: Axios interceptor on 401 → one in-flight refresh → retry queued requests. On page load call `/auth/refresh` to restore the session.
- Logout revokes the family and clears the cookie; "log out all devices" revokes by userId.

## Passwords
BCrypt cost 12 (DelegatingPasswordEncoder). Min 8 chars, block common passwords; never log. Reset tokens single-use, hashed, 30-minute TTL. Generic login/forgot messages (no user enumeration).

## Authorization
RoleHierarchy USER < MODERATOR < ADMIN. `@PreAuthorize` + ownership checks in services. Reputation-gated privileges (e.g. downvote at 50+).

## Rate limiting (Bucket4j)
| Endpoint | Limit |
|---|---|
| login | 5/min per IP + 10/hour per account |
| register | 3/hour per IP |
| ask | 10/day per user (new accounts 3) |
| answer | 30/hour per user |
| vote | 60/min per user |
| report | 20/day per user |
In-memory for one instance; `bucket4j-redis` when scaled out. Respond 429 Problem + `Retry-After`. Behind a proxy, derive client IP from trusted `X-Forwarded-For` only.

## HTTP hardening
CORS allowlist from env with credentials; CSRF for cookie endpoints via SameSite=Strict + Origin header check (or Spring CSRF cookie token); headers: CSP, HSTS, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy: geolocation=(self)`.

## Input & content
Jakarta validation on all DTOs; Markdown sanitized (DOMPurify client, OWASP Java HTML Sanitizer server if HTML is stored). Never pass user-supplied maps into Mongo queries. Uploads: pre-signed URL with content-type and size conditions, verify magic bytes, strip EXIF GPS.

## Privacy
Display coarse locations for users' home areas. Data export/delete endpoints (India DPDP Act 2023 / GDPR readiness). No PII in logs.

## Supply chain & ops
Dependabot, `npm audit`, OWASP dependency-check, CodeQL. Secrets in GitHub Actions secrets / cloud secret manager. Actuator exposes only `health,info,prometheus`.
