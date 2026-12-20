# AskLocals

A neighbourhood Q&A application built with React, Spring Boot and MongoDB. The local build supports real accounts, questions and replies with photo and video attachments, comments, votes, accepted answers, private bookmarks, notifications and moderator review.

Follow the [local setup and testing guide](docs/LOCAL.md). Both the API and database are required. Hosting the frontend alone will show a connection error.

## Hosted version

[AskLocals](https://asklocals.vercel.app) uses the frontend directory on Vercel. The API rewrite in `frontend/vercel.json` must precede the SPA fallback so sessions, uploads and API responses stay on the same origin.

Render builds the backend directory from main using its Dockerfile. The hosted profile uses PORT and requires MONGODB_URI from the service environment. Use a database-specific Atlas user with readWrite on asklocals and restrict network access to the service's current outbound ranges. Never commit the URI. The hosted cluster is separate from development data.

Check [API readiness](https://asklocals.vercel.app/api/health) after deployments. Expect JSON with status UP. If the direct Render endpoint works but Vercel returns HTML, check the Vercel project root and rewrite order. The free instance can sleep when idle. In-memory sessions expire on restart. MongoDB stores accounts, posts and attachments independently of the web process.
