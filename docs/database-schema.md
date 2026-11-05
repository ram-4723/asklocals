# Database schema (PROPOSED — reconcile with audit)

## users
```json
{ "_id": "ObjectId", "email": "lowercased", "username": "unique", "passwordHash": "bcrypt",
  "displayName": "", "bio": "", "avatarUrl": "", "roles": ["USER"], "languages": ["en"],
  "homeLocation": { "type": "Point", "coordinates": [77.64, 12.97] }, "homePlaceId": "ObjectId",
  "verifiedLocalPlaceIds": [], "reputation": 0, "badges": [{"code":"FIRST_ANSWER","at":"ISODate"}],
  "emailVerified": false, "status": "ACTIVE|SUSPENDED|DELETED", "createdAt": "", "updatedAt": "", "version": 0 }
```
Indexes: `email` unique, `username` unique (collation strength 2), `homeLocation` 2dsphere, `reputation` -1.

## refresh_tokens
`{ _id, userId, familyId, tokenHash, expiresAt, revokedAt, replacedBy, userAgent, ip, createdAt }`
Indexes: `tokenHash` unique, `userId`, `familyId`, TTL on `expiresAt` (expireAfterSeconds 0).

## questions
```json
{ "_id": "", "authorId": "", "title": "", "body": "", "slug": "", "tags": ["food"], "placeId": "",
  "location": {"type":"Point","coordinates":[77.64,12.97]}, "radiusKm": 5,
  "score": 0, "answerCount": 0, "viewCount": 0, "acceptedAnswerId": null,
  "status": "OPEN|CLOSED|HIDDEN|DELETED", "lastActivityAt": "", "createdAt": "", "updatedAt": "", "version": 0 }
```
Indexes: `{location:"2dsphere", status:1}`, `{status:1,lastActivityAt:-1,_id:-1}`, `{tags:1,lastActivityAt:-1}`, `{authorId:1,createdAt:-1}`, `{placeId:1,score:-1}`. Atlas Search index on `title`, `body`, `tags` (autocomplete on `title`).

## answers
`{ _id, questionId, authorId, body, score, accepted, isLocalAuthor, status, createdAt, updatedAt, version }`
Indexes: `{questionId:1, accepted:-1, score:-1}`, `{authorId:1, createdAt:-1}`.

## votes
`{ _id, userId, targetType: "QUESTION|ANSWER", targetId, value: 1|-1, createdAt }` — unique `{userId,targetType,targetId}`; apply score delta with `$inc`.

## places
`{ _id, name, slug, kind: CITY|NEIGHBOURHOOD|LANDMARK, parentId, centroid: Point, boundary: Polygon?, stats }` — 2dsphere on `centroid` and `boundary`, unique `slug`.

## comments, bookmarks, follows
- comments `{targetType,targetId,authorId,body,createdAt}` idx `{targetId:1,createdAt:1}`
- bookmarks `{userId,questionId,createdAt}` unique `{userId,questionId}`
- follows `{userId,targetType: PLACE|TAG|USER,targetId}` unique compound

## notifications
`{ userId, type, payload, readAt, createdAt }` idx `{userId:1, readAt:1, createdAt:-1}`; optional TTL 90 days.

## reports / audit_logs / media
- reports `{reporterId,targetType,targetId,reason,note,status: OPEN|RESOLVED|REJECTED,handledBy,createdAt}` idx `{status:1,createdAt:1}`
- audit_logs `{actorId,action,targetType,targetId,meta,createdAt}`
- media `{ownerId,key,contentType,size,width,height,status: PENDING|READY,createdAt}`

## Query examples
Nearby feed:
```js
db.questions.aggregate([
  { $geoNear: { near: {type:"Point",coordinates:[77.64,12.97]}, distanceField:"dist", maxDistance:10000, query:{status:"OPEN"}, spherical:true } },
  { $limit: 20 } ])
```
Cursor pagination (recent): cursor = base64(`{lastActivityAt,_id}`); query `{$or:[{lastActivityAt:{$lt:t}},{lastActivityAt:t,_id:{$lt:id}}]}` sorted `{lastActivityAt:-1,_id:-1}`.
