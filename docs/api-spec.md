# API outline (/api/v1)

| Method | Path | Auth | Notes |
|---|---|---|---|
| POST | /auth/register | – | rate limited |
| POST | /auth/login | – | sets refresh cookie, returns accessToken |
| POST | /auth/refresh | cookie | rotates refresh token |
| POST | /auth/logout | cookie | revokes family |
| POST | /auth/password/forgot · /auth/password/reset | – | generic responses |
| GET/PATCH | /users/me | user | |
| GET | /users/{username} | – | public profile |
| GET | /questions?near=lat,lng&radiusKm=&tag=&sort=recent\|top\|unanswered&cursor=&limit= | – | feed |
| POST | /questions | user | Idempotency-Key |
| GET/PATCH/DELETE | /questions/{id} | – / owner / mod | |
| GET/POST | /questions/{id}/answers | – / user | |
| POST | /answers/{id}/accept | question owner | |
| PUT/DELETE | /votes/{targetType}/{targetId} | user | body `{value}` |
| GET | /search?q=&near= · /search/suggest?q= | – | Atlas Search |
| PUT/DELETE | /bookmarks/{questionId} | user | |
| GET | /notifications?cursor= · POST /notifications/read | user | |
| POST | /reports | user | |
| GET | /places/{slug} | – | |
| POST | /media/upload-url | user | pre-signed PUT |
| GET/PATCH | /admin/reports · /admin/users | mod/admin | offset pagination |

## Error format (Problem Details)
```json
{ "type":"https://asklocals.app/problems/validation", "title":"Validation failed", "status":400,
  "detail":"Request validation failed", "instance":"/api/v1/questions", "traceId":"4bf92f35...",
  "errors":[{"field":"title","message":"size must be between 15 and 150"}] }
```
## Page format
`{ "items": [...], "nextCursor": "eyJ0Ijo..." }` (`null` at the end)
