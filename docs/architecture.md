# Architecture

```mermaid
flowchart LR
  U[Browser / PWA] -->|HTTPS| CDN[CDN: static + media]
  U -->|/api/v1| API[Spring Boot modular monolith]
  API --> M[(MongoDB Atlas)]
  API -.optional.-> R[(Redis)]
  API -->|pre-signed URLs| S3[(S3 / R2)]
  CDN --> S3
  API --> MAIL[Email provider]
  API --> OBS[Logs / Metrics / Traces]
```

## Modules
```mermaid
flowchart TB
  auth --> user
  question --> place
  question --> search
  answer --> question
  vote --> question
  vote --> answer
  moderation --> question
  moderation --> answer
  answer -. AnswerCreatedEvent .-> notification
  vote -. VoteCastEvent .-> reputation
  admin --> moderation
  admin --> user
```
Cross-module calls go through public service interfaces or `ApplicationEvent`s.

## Package layout
```
com.asklocals
 ├─ common (config, error, security, ratelimit, web)
 ├─ auth     { api, application, domain, infra }
 ├─ user     { ... }
 ├─ question { ... }
 └─ answer, vote, place, search, moderation, notification, media, admin
```

## Request flow
```mermaid
sequenceDiagram
  participant C as Client
  participant F as Filters (RateLimit, JWT)
  participant Ctl as Controller
  participant S as Service
  participant Repo as Repository
  C->>F: POST /api/v1/questions (Bearer)
  F->>Ctl: authenticated principal
  Ctl->>S: validated DTO
  S->>Repo: save()
  S-->>S: publish QuestionCreatedEvent
  Ctl-->>C: 201 Created + Location
```

## Refresh rotation
```mermaid
sequenceDiagram
  participant B as Browser
  participant A as /auth/refresh
  participant DB as refresh_tokens
  B->>A: cookie al_rt=R1
  A->>DB: find hash(R1)
  alt R1 already revoked (reuse)
    A->>DB: revoke whole family
    A-->>B: 401, clear cookie
  else valid
    A->>DB: revoke R1, insert R2 (same family)
    A-->>B: 200 accessToken + Set-Cookie R2
  end
```

## Express → Spring migration (strangler)
```mermaid
flowchart LR
  FE[React] --> GW[Reverse proxy / Vite proxy]
  GW -->|migrated routes| SB[Spring Boot]
  GW -->|remaining routes| EX[Express]
  SB --> DB[(Same MongoDB)]
  EX --> DB
```
Both backends share the DB during migration; keep the schema backward compatible.
