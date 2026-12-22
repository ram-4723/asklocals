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

Before sign-in, GET /api/state returns the place catalogue with empty community data. A valid guest or member session unlocks profiles, photos, videos and questions. With a session, GET /api/state returns public profiles and visible conversations plus the current session's bookmarks, likes, read notifications and moderator queue where permitted. The app refreshes every 15 seconds and after changes. POST requests require X-AskLocals set to 1. Cross-origin access is disabled. Spring Session stores sessions in MongoDB so API restarts preserve sign-ins. The HttpOnly cookie lasts eight hours. The server expires idle sessions after eight hours. Logout invalidates the session immediately.

- POST /api/auth/guest accepts a display name, hometown and optional age and gender. These are session-only. Guests can read posts but need an account to publish or interact.
- /api/auth/register, /api/auth/login and /api/auth/logout manage email and password sessions. Registration and manual sign-in ask for a city and neighbourhood. Selecting a search result by click or Enter, or choosing a neighbourhood from the dropdown, collapses the picker to a summary. Change reopens it. Confirming the choice sets the hometown shown in Explore Communities. Returning members can confirm or change their saved choice via /api/auth/home. Restoring a session skips this step.
- /api/profile/me reads or updates the signed-in member's profile. /api/profile/{username} returns the public profile with privacy fields filtered on the server. /api/profile/media/{avatar|cover} uploads or removes the member's own JPEG/PNG image; GET /api/profile/media/{id} serves it only while its profile visibility allows it.
- /api/questions creates a question in one of the neighbourhoods in Places.java. The question title is required (15–200 characters). Context is optional on create and edit, up to 10,000 characters. Published questions and answers display one attachment at a time. Swipe or use the arrow controls to browse, and select a photo to enlarge it. Each answer has its own comment thread. A question may include an optional location object with latitude, longitude and a public label. Exact map coordinates are visible on the post, so members should pin a public place rather than a home.
- PUT and DELETE /api/questions/{id} let only the question's author update or hide that post. Updates can keep or replace up to four attachments; removed files are deleted from GridFS once nothing references them.
- /api/questions/{id}/answers, /comments/{answerId}, /accept/{answerId}, /vote/{targetId}/{value}, /bookmark and /reports are conversation operations under the same question prefix. Only an answer's author may delete it with DELETE /api/questions/{id}/answers/{answerId}; deleting an accepted answer clears the accepted-answer marker.
- /api/read stores notification read status. POST /api/reports/{id}/RESOLVED hides the question. REJECTED dismisses a report. Only accounts with moderator true in MongoDB may review reports. Registration never grants this flag.

The vote endpoint toggles a like with 1. For older clients, -1 removes a like. Only positive entries contribute to the like count.

## Scope

This is a single-server development build. Spring Web provides routes, Validation checks inputs, MongoDB stores accounts, reports and versioned conversations, Spring Security Crypto hashes passwords, and Spring Boot Test provides integration testing. Browser sessions replace the proposed token flow for now. Revisit abuse controls before scaling. Replace the full feed snapshot and embedded replies with paginated queries before large deployments.

Still pending are email verification and recovery, trusted moderator provisioning, reputation rules, distance search, backups, and a fuller security and accessibility review. Map pins are attached to public questions; they do not provide GPS distance ranking.

## Photos and videos

Use Add photos or videos while writing a question or answer. Text requirements still apply. Select up to four files per post, 60 MiB combined. JPEG and PNG images are limited to 10 MiB and 40 megapixels each. MP4 and WebM clips are limited to 50 MiB each. Playback depends on browser codec support. Files are public and retain original metadata. Do not share private footage or location information.

Question authors can edit the text, neighbourhood, public map pin and attachments later, or delete the post. Answer authors can delete their own answers. The form shows upload progress. Profile photos and covers accept JPEG or PNG up to 5 MiB after local compression.

POST multipart/form-data to the question or answer endpoint with a JSON post part and repeated files parts. Text-only JSON requests still work. Uploaded bytes live in MongoDB GridFS (media.files and media.chunks). Back up these collections with questions. GET /api/media/{questionId}/{id} supports ranges and requires the attachment to belong to a visible thread. Hiding a question blocks retrieval but retains the data.

Video checks identify container headers only. Production still needs full media validation, transcoding, metadata stripping, quotas and storage lifecycle controls.

## Automatic compression

Both editors optimize selected files locally before uploading. Source limits are 25 MiB per photo and 150 MiB per video. The server size limits above still apply after optimization. Small files (under 256 KiB for photos or 1 MiB for clips) pass through unchanged. Larger photos are resized to fit 2048 pixels on the longest edge and encoded as JPEG at 84% quality or PNG for transparency. Larger videos target a maximum long edge of 1280 pixels, using AVC for MP4 and VP8 for WebM. Mediabunny is loaded on demand to transcode with browser codecs and preserve audio tracks without an external service. Unsupported files and results with no size savings keep the original if within upload limits. Compression is lossy and does not guarantee metadata removal.

## Home feed and onboarding

Kopar Khairane in Navi Mumbai is the default for guests, new members and older accounts without a saved selection. The server validates stable neighbourhood IDs and derives the city from the catalogue. POST /api/auth/home changes the signed-in member’s home. For guests the same endpoint saves a hometown just for the session. Profiles show the city. Optional age and gender stay in the account record and are excluded from feed and profile responses.

For You shows public questions from every city in newest-first order, so a post can reach members outside its neighbourhood. The Explore sort menu can switch between oldest first, newest first and most helpful. Unanswered also spans all cities. The hometown and Nearby tabs stay location-scoped, and Following shows posts from followed places and people. Search and place pages allow exploring outside the home city. This is browser-side personalization of public content, not an access boundary or GPS-based distance ranking.

## Community dashboard

The shared shell and home feed use the responsive community dashboard. Plus Jakarta Sans Variable is bundled from `@fontsource-variable/plus-jakarta-sans` for the dashboard, and Baloo 2 Variable weight 800 from `@fontsource-variable/baloo-2` is used for the AskLocals wordmark. The skyline hero and topic tiles are local image assets in frontend/public.

Question pins use Leaflet and the standard OpenStreetMap raster tile service. The map shows OpenStreetMap attribution. Tile availability is best effort and depends on the public service; no map provider key is required.

The dashboard community switcher lets guests browse a selected neighbourhood for their guest session. A signed-in member can make that neighbourhood their home. For You includes public questions from all supported cities. Explore searches public questions, people and places.

## Profiles

Members can update their display name, username, home neighbourhood, short headline and introduction, favourite foods and food spots, hobbies, interests, languages, local places, local knowledge, work or study, website, social links, profile photo and cover. Optional profile details have server-enforced visibility settings. A member can hide the profile details page; public questions and answers remain public. Email, age, gender, saved questions and private group data are not included in the profile API. Profile activity counts come from stored questions, answers, votes and accepted answers; badges and reputation points are not fabricated.

The Following feed includes followed authors and neighbourhoods and shows controls to unfollow them. Question cards link to answers and profiles and include helpful votes, saves, view counts and question options. Registration, search, community and place pages, saved questions, notifications and dark mode are available from the dashboard. The inline composer opens the same question form as Ask a Question and carries its text and attachments into the draft.

## Friends and groups

Members can send, accept, decline or cancel friend requests and remove a friend. Private groups are created from the signed-in member and selected accepted friends. Group names, descriptions, membership, and latest activity are returned only to members through the signed-in state response. Group creation is limited to 30 selected friends and group names to 60 characters. Each group opens a private, membership-checked room with chat, separate posts, comments and photo or video sharing. Chat refreshes every eight seconds while open. Group pictures and videos are served only after server-side membership checks, including when a member removes another or deletes the group. The group creator can add accepted friends, remove members, transfer admin, leave after transferring admin, or delete the group. Members can leave at any time. Chat and post history is paged by the server, and members can see group activity in notifications. Group messages and posts are private and are not returned by the public question feed.

## Colour palette

The dashboard uses charcoal, coral, warm cream and amber. Coral is reserved for primary actions and active accents, while charcoal text keeps contrast on the light cream surfaces. The dark theme keeps the same warm accent colours.
