# AskLocals

AskLocals is a neighbourhood question-and-answer website. The `frontend` folder is a complete, responsive, runnable browser demo with seeded Bengaluru conversations and local-only interactions. The product brief, audit, architecture proposal, API specification, and reference backend templates are included for extending the demo into a hosted service.

## Project contents

- `ASKLOCALS_MASTER_PROMPT.md` and `AGENTS.md`: product requirements and project conventions.
- `docs/`: API, architecture, schema, security, testing, deployment, and audit documentation.
- `assets/`: original logos, illustrations, and favicon assets.
- `kit/design/`: reference tokens and components.
- `kit/backend-templates/`: reference Spring Boot and Docker files. These are not a complete backend.

## Run the website

Requirements: Node.js 20.19+ or 22.12+.

```powershell
cd frontend
npm ci
npm run dev
```

Open the localhost URL printed by Vite. To create a static production bundle, run `npm run build`; the result is in `frontend/dist`. To preview that bundle locally, run `npm run preview`.

## Demo behavior

This release is a frontend demo. Sample conversations, sign-in, bookmarks, votes, answers, reports, and theme preference are stored in the current browser only. Sign-in does not create a real account, and there is no hosted API, email delivery, media upload, or production moderation. The demo has no server-side authentication or shared database. Do not use it for sensitive personal information.

The proposed live backend architecture and API contract are documented in `docs/architecture.md`, `docs/api-spec.md`, and `docs/openapi.yaml`. The files in `kit/backend-templates/` are references, not a functioning backend.

## Checks

```powershell
cd frontend
npm run lint
npm run typecheck
npm test
npm run build
```
