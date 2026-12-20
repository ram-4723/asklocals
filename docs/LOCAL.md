# Running AskLocals locally

Use a JDK that supports Java 21, Node 22.12+ and MongoDB 8. Keep MongoDB on loopback. From the repository root, start MongoDB with Docker Compose or use a local MongoDB instance.

```powershell
docker compose up -d mongo
cd backend
.\mvnw.cmd spring-boot:run
```

In a second terminal from the repository root run

```powershell
cd frontend
npm ci
npm run dev
```

Open the Vite URL. Select Sign in and then Create an account. Use a second browser profile to test replies. The database begins empty. No sample posts or previous demo identities are imported.

The default API listens on 127.0.0.1 port 8080. Set MONGODB_URI for Spring or API_URL for Vite to override the local defaults. The development proxy keeps requests on one origin. A static Vercel deployment alone cannot run this version. Route /api to Spring before the SPA rewrite and require HTTPS for any hosted installation.

## Verification

Run npm run lint, npm run typecheck, npm test and npm run build in frontend. For integration tests set TEST_MONGO_PORT to a running local MongoDB port, then run .\mvnw.cmd verify in backend. Without that variable the integration tests skip. Each suite uses a random asklocals_test_ database and removes it after testing.

## Implemented API

GET /api/state returns public profiles and visible conversations plus the current session's bookmarks, vote choices, read notifications and moderator queue where permitted. The app refreshes every 15 seconds and after changes. POST requests require X-AskLocals set to 1. Cross-origin access is disabled. Sessions expire after eight idle hours or on API restart.

- /api/auth/register, /api/auth/login and /api/auth/logout manage email and password sessions.
- /api/questions creates a question in one of the neighbourhoods in Places.java.
- /api/questions/{id}/answers, /comments/{answerId}, /accept/{answerId}, /vote/{targetId}/{value}, /bookmark and /reports are conversation operations under the same question prefix.
- /api/read stores notification read status. POST /api/reports/{id}/RESOLVED hides the question. REJECTED dismisses a report. Only accounts with moderator true in MongoDB may review reports. Registration never grants this flag.

## Scope

This is a single-server development build. Spring Web provides routes and sessions, Validation checks inputs, MongoDB stores accounts, reports and versioned conversations, Spring Security Crypto hashes passwords, and Spring Boot Test provides integration testing. Browser sessions replace the proposed token flow for now. Revisit session storage and abuse controls before scaling. Replace the full feed snapshot and embedded replies with paginated queries before large deployments.

Still pending are email verification and recovery, trusted moderator provisioning, profile editing, reputation rules, maps and distance search, production deployment, backups, and security and accessibility review. The design and OpenAPI files describe a future target.

## Photos and videos

Use Add photos or videos while writing a question or answer. Text requirements still apply. Select up to four files per post, 60 MiB combined. JPEG and PNG images are limited to 10 MiB and 40 megapixels each. MP4 and WebM clips are limited to 50 MiB each. Playback depends on browser codec support. Files are public and retain original metadata. Do not share private footage or location information.

POST multipart/form-data to the question or answer endpoint with a JSON post part and repeated files parts. Text-only JSON requests still work. Uploaded bytes live in MongoDB GridFS (media.files and media.chunks). Back up these collections with questions. GET /api/media/{questionId}/{id} supports ranges and requires the attachment to belong to a visible thread. Hiding a question blocks retrieval but retains the data.

Video checks identify container headers only. Production still needs full media validation, transcoding, metadata stripping, quotas and storage lifecycle controls.

## Automatic compression

Both editors optimize selected files locally before uploading. Source limits are 25 MiB per photo and 150 MiB per video. The server size limits above still apply after optimization. Small files (under 256 KiB for photos or 1 MiB for clips) pass through unchanged. Larger photos are resized to fit 2048 pixels on the longest edge and encoded as JPEG at 84% quality or PNG for transparency. Larger videos target a maximum long edge of 1280 pixels, using AVC for MP4 and VP8 for WebM. Mediabunny is loaded on demand to transcode with browser codecs and preserve audio tracks without an external service. Unsupported files and results with no size savings keep the original if within upload limits. Compression is lossy and does not guarantee metadata removal.

## Home feed and onboarding

Kopar Khairane in Navi Mumbai is the default for guests, new members and older accounts without a saved selection. The server validates stable neighbourhood IDs and derives the city from the catalogue. POST /api/auth/home changes the signed-in member’s home. Guests can browse other places without saving them. Profiles show the city. Optional age and gender stay in the account record and are excluded from feed and profile responses.

For You takes up to four home questions followed by one other question from the same city, filling gaps from either group. Sorting applies within each group. Search and place pages allow exploring outside the home city. This is browser-side personalization of public content, not an access boundary or GPS-based distance ranking.

## Community dashboard

The shared shell and home feed use the responsive community dashboard. Plus Jakarta Sans Variable is bundled from @fontsource-variable/plus-jakarta-sans so the dashboard uses a consistent, offline-available typeface. The skyline hero and topic tiles are local image assets in frontend/public.

The dashboard community switcher lets guests browse a selected neighbourhood in the current browser tab. A signed-in member can make that neighbourhood their home. For You includes public questions from the selected neighbourhood and other neighbourhoods in its city. Explore searches public questions, people and places.

The Following feed includes followed authors and neighbourhoods and shows controls to unfollow them. Question cards link to answers and profiles and include helpful votes, saves, view counts and question options. Registration, search, community and place pages, saved questions, notifications and dark mode are available from the dashboard. The inline composer opens the same question form as Ask a Question and carries its text and attachments into the draft.

## Friends and groups

Members can send, accept, decline or cancel friend requests and remove a friend. Private groups are created from the signed-in member and selected accepted friends. Group names, descriptions and membership are returned only to members through the signed-in state response. Group creation is limited to 30 selected friends and group names to 60 characters. Groups currently organize members and do not provide group messaging.

## Colour palette

The dashboard uses charcoal, coral, warm cream and amber. Coral is reserved for primary actions and active accents, while charcoal text keeps contrast on the light cream surfaces. The dark theme keeps the same warm accent colours.
