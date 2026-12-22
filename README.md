# AskLocals

**Your neighbourhood, answered.** AskLocals is a neighbourhood Q&A app where people ask practical local questions, like food, transport, housing, colleges and weekend plans, and get answers from people who know the area.

**Live demo:** https://asklocals.vercel.app/

![AskLocals feed](frontend/public/assets/og/og-image.png)

## Features

- **Neighbourhood feeds:** For You, your hometown, Nearby, Unanswered and Following. Search across Indian cities and choose a hometown. Feeds show the newest questions first.
- **Questions with optional context:** a 3-step ask flow (place → question → topics), up to 5 tags, up to 4 photo/video attachments, and an optional public map pin.
- **Answers and discussion:** one-at-a-time photo and video slideshows, comments grouped by answer, and an accepted answer chosen by the question author.
- **Likes and saves:** like questions and answers, bookmark questions privately, and follow people and places.
- **Profiles:** profile and cover photos, bio, interests, local knowledge, visibility controls, and stats.
- **Community features:** friends and friend requests, private group chat, photo and video posts with comments, member and admin controls, notifications, reporting, and moderator review.
- **Media handling:** client-side compression before upload, stored in MongoDB GridFS.
- **Light and dark mode.**

## Tech stack

| Layer | Technology |
|---|---|
| Frontend | React 19, TypeScript, Vite 8, React Router 7, TanStack Query, React Hook Form + Zod, lucide-react, Motion, Leaflet |
| Backend | Java, Spring Boot, session-cookie authentication, Jakarta Validation |
| Database | MongoDB (Atlas in production), GridFS for media |
| Hosting | Vercel (frontend, with an `/api` rewrite), Render (backend Docker service) |

## Architecture

```
Browser ──> Vercel (frontend/dist)
              └─ /api/*  ──rewrite──> Render Spring Boot API ──> MongoDB
```

- `frontend/src/App.tsx` declares the routes. `components/Shell.tsx` is the layout: header, sidebar and account menu.
- `frontend/src/lib/community.ts` holds the API client and the `useCommunity()` query, which loads `GET /api/state` and refreshes every 15 seconds.
- `backend/src/main/java/local/ask/` is organised by feature: `Accounts`, `Community` (questions, answers, comments, likes, bookmarks, reports), `Media`, `Places`, `Profiles`, `Social`.
- The frontend and API share one origin through the Vercel rewrite, so the session cookie stays first-party.

## Run locally

Use Node 22.12+, Java 21 and Docker. See [local setup](docs/LOCAL.md) for Windows instructions.

```bash
docker compose up -d mongo

cd backend
./mvnw spring-boot:run

```

In a second terminal from the project root, run

```bash
cd frontend
npm ci
npm run dev
```

The Vite dev server proxies `/api` to `http://127.0.0.1:8080`.

## Checks

```bash
cd frontend && npm run lint && npm run typecheck && npm test && npm run build
cd ../backend && TEST_MONGO_PORT=27017 ./mvnw -q verify
```

## API overview

| Method | Path | Purpose |
|---|---|---|
| GET | `/api/health` | Readiness check |
| GET | `/api/state` | Place catalogue before sign-in. People and posts with a guest or member session. Personal activity for members only. |
| POST | `/api/auth/guest` | Start a temporary browsing session without an email address |
| POST | `/api/auth/register`, `/api/auth/login`, `/api/auth/logout` | Accounts |
| POST | `/api/questions` | Ask a question (JSON or multipart with files) |
| PUT / DELETE | `/api/questions/{id}` | Author edits / hides a question |
| POST | `/api/questions/{id}/answers` | Answer a question |
| DELETE | `/api/questions/{id}/answers/{answerId}` | Author deletes an answer |
| POST | `/api/questions/{id}/vote/{target}/{value}` | Like / unlike a question or answer |
| POST | `/api/questions/{id}/bookmark` | Save a question |
| POST | `/api/questions/{id}/comments/{answerId}` | Comment on an answer |
| POST | `/api/questions/{id}/reports` | Report a question |

See also [docs/LOCAL.md](docs/LOCAL.md), [docs/api-spec.md](docs/api-spec.md), [docs/deployment.md](docs/deployment.md).

## Deployment

Spring Session MongoDB keeps sign-ins available after API restarts. A browser cookie identifies the session for up to eight hours. Members and guests choose a hometown. Guests can browse without an email address. Their name, hometown and optional age and gender stay in the temporary session. Posting requires a member account.

[AskLocals](https://asklocals.vercel.app) uses the frontend directory on Vercel. The API rewrite in `frontend/vercel.json` must precede the SPA fallback so sessions, uploads and API responses stay on the same origin.

Render builds the backend directory from main using its Dockerfile. The hosted profile uses PORT and requires MONGODB_URI from the service environment. Use a database-specific Atlas user with readWrite on asklocals and restrict network access to the service's current outbound ranges. Never commit the URI. The hosted cluster is separate from development data.

Check [API readiness](https://asklocals.vercel.app/api/health) after deployments. Expect JSON with status UP. If the direct Render endpoint works but Vercel returns HTML, check the Vercel project root and rewrite order.

## Notes

- Email verification, password recovery and moderator provisioning are still pending (see `docs/LOCAL.md`).
- Never commit `MONGODB_URI`. It is provided through the Render environment.
