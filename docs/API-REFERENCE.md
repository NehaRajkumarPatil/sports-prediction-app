# REST API Reference

All endpoints are registered under `/api`. Bodies and responses use JSON unless
the response is `204 No Content`. IDs are positive database IDs (returned as
JSON numbers by current services). List query parameters `page` (default `1`)
and `limit` (default `20`, maximum `100`) are supported where shown.

## Authentication and response conventions

Authenticated calls use:

```http
Authorization: Bearer <accessToken>
Content-Type: application/json
```

Registration/login return a `user` object with safe user fields and an
`accessToken`. Password hashes are not included. Admin endpoints require the
current database role to be `admin`.

Paginated response:

```json
{
  "items": [],
  "pagination": { "page": 1, "limit": 20, "total": 0, "totalPages": 0 }
}
```

Error body is `{ "error": "message" }`; validation errors can include `details`.
Statuses: `400` invalid input/JSON, `401` missing or invalid auth, `403`
non-admin, `404` missing resource, `409` duplicate/state/balance conflict,
`413` JSON body too large, `422` validly shaped but invalid business
relationship, and `500` unexpected server failure. A successful delete returns
`204` with no body.

## Health

### `GET /api/health`

Access: public. No request body.

Example response (`200`):

```json
{
  "status": "ok",
  "service": "sports-prediction-api",
  "databaseConfigured": true
}
```

Note: this handler reports configuration presence, not a live database probe.

## Authentication and profile

### `POST /api/auth/register`

Access: public. Fields: `name` (1–100 chars), `email` (valid, max 254), and
`password` (8–72 UTF-8 bytes). Unknown fields, including `role`, are rejected.

```json
{ "name": "Alex User", "email": "alex@example.com", "password": "example-only-password" }
```

Response `201`:

```json
{
  "user": {
    "id": 42, "email": "alex@example.com", "name": "Alex User", "role": "user",
    "virtualCredits": "1000.00", "createdAt": "2026-12-14T08:00:00.000Z",
    "updatedAt": "2026-12-14T08:00:00.000Z"
  },
  "accessToken": "<JWT omitted>"
}
```

Initial virtual credits are controlled by `INITIAL_VIRTUAL_CREDITS` and recorded
in the credit ledger transactionally. Duplicate email: `409`.

### `POST /api/auth/login`

Access: public. Fields: `email`, `password`.

```json
{ "email": "alex@example.com", "password": "example-only-password" }
```

Response `200`: same safe `{ "user": { ... }, "accessToken": "..." }` shape as
registration. Invalid credentials: `401`.

### `GET /api/users/profile`

Access: authenticated user or admin. No body.

Response `200`: `{ "user": { "id", "email", "name", "role", "virtualCredits", "createdAt", "updatedAt" } }`.

### `PUT /api/users/profile`

Access: authenticated user or admin. At least one of `name` (1–100 chars) or
`email` (valid, max 254); no other fields allowed.

```json
{ "name": "Alex Updated", "email": "alex.updated@example.com" }
```

Response `200`: same `{ "user": { ... } }` shape as profile GET. Duplicate
email: `409`.

## Sports

### `GET /api/sports?page=1&limit=20&isActive=true`

Access: public. `isActive` optionally `true|false`.

Response `200`: paginated sports; each item contains `id`, `name`, `slug`,
`description`, `isActive`, `createdAt`, and `updatedAt`.

### `GET /api/sports/:id`

Access: public.

Response `200`: `{ "sport": { "id", "name", "slug", "description", "isActive", "createdAt", "updatedAt", "teamCount" } }`.
Missing ID: `404`.

### `POST /api/admin/sports`

Access: admin. Body fields: `name`, `slug`, optional nullable `description`,
optional `isActive` (defaults true).

```json
{ "name": "Football", "slug": "football", "description": "Association football", "isActive": true }
```

Response `201`: `{ "sport": { ...sport fields... } }`. Duplicate name/slug: `409`.

### `PUT /api/admin/sports/:id`

Access: admin. Body is a nonempty subset of create fields.

```json
{ "description": "Updated description", "isActive": false }
```

Response `200`: `{ "sport": { ...sport fields... } }`. Missing ID: `404`;
duplicate name/slug: `409`.

### `DELETE /api/admin/sports/:id`

Access: admin. No body. Response `204`; missing ID: `404`; referenced sport:
`409`.

## Teams

### `GET /api/teams?page=1&limit=20&sportId=1&isActive=true`

Access: public. `sportId` and `isActive` are optional.

Response `200`: paginated teams. Each item contains `id`, `sportId`, `sportName`,
`sportSlug`, `name`, `shortName`, `country`, `logoUrl`, `isActive`,
`createdAt`, and `updatedAt`.

### `GET /api/teams/:id`

Access: public.

Response `200`: `{ "team": { ...team list fields... } }`. Missing ID: `404`.

### `POST /api/admin/teams`

Access: admin. Required fields `sportId`, `name`, `shortName`; optional nullable
`country`, nullable valid `logoUrl`, and `isActive` (defaults true).

```json
{ "sportId": 1, "name": "Sample City", "shortName": "SC", "country": "Example", "isActive": true }
```

Response `201`: `{ "team": { ...team fields... } }`. Missing sport: `422`;
duplicate sport-scoped name/short name: `409`.

### `PUT /api/admin/teams/:id`

Access: admin. Body is a nonempty subset of create fields.

```json
{ "shortName": "SCX", "isActive": false }
```

Response `200`: `{ "team": { ...team fields... } }`. Missing team: `404`;
duplicate fields: `409`; sport change blocked by match references: `409`.

### `DELETE /api/admin/teams/:id`

Access: admin. No body. Response `204`; missing team: `404`; referenced team:
`409`.

## Matches

### `GET /api/matches?page=1&limit=20&sportId=1&status=scheduled`

Access: public. Optional `sportId`; optional status in `scheduled`, `live`,
`completed`, `postponed`, `cancelled`.

Response `200`: paginated match records containing `id`, sport fields,
participating team IDs/names/short names, `scheduledAt`, `status`, `venue`,
`details`, `createdBy`, timestamps, `homeScore`, `awayScore`, and
`winningTeamId` (result fields can be null).

### `GET /api/matches/upcoming?page=1&limit=20&sportId=1`

Access: public. Optional sport filter. Returns future matches with status
`scheduled`; response `200` with the same paginated match shape.

### `GET /api/matches/completed?page=1&limit=20&sportId=1`

Access: public. Optional sport filter. Returns status `completed`; response
`200` with the same paginated match shape.

### `GET /api/matches/:id`

Access: public. Response `200`: `{ "match": { ...match list fields... } }`.
Missing ID: `404`.

### `POST /api/admin/matches`

Access: admin. Required `sportId`, `homeTeamId`, `awayTeamId`, and future ISO
datetime `scheduledAt` with timezone offset. Optional nullable `venue`,
`details`.

```json
{
  "sportId": 1,
  "homeTeamId": 2,
  "awayTeamId": 3,
  "scheduledAt": "2027-01-10T18:00:00Z",
  "venue": "Example Arena",
  "details": "Exhibition fixture"
}
```

Response `201`: `{ "match": { ...match fields... } }`. Same team or invalid
sport/team relationship: `422`.

### `PUT /api/admin/matches/:id`

Access: admin. Body is a nonempty subset of create fields; supplied schedule
must remain in the future.

```json
{ "scheduledAt": "2027-01-11T18:00:00Z", "venue": "Updated Arena" }
```

Response `200`: `{ "match": { ...match fields... } }`. Missing match: `404`;
invalid team/sport relationship or same team: `422`.

### `PUT /api/admin/matches/:id/status`

Access: admin. Body:

```json
{ "status": "live" }
```

Allowed values: `scheduled`, `live`, `completed`, `postponed`, `cancelled`.
Response `200`: `{ "match": { ...match fields... } }`. Missing match: `404`.

### `POST /api/admin/matches/:id/result`

Access: admin. This endpoint both records the result and settles predictions.
Body:

```json
{ "winning_team_id": 2, "home_score": 2, "away_score": 1 }
```

Scores accept nonnegative decimals with up to two places. Winner must be one of
the match teams and have the higher score; draws are not accepted by this
endpoint's validator. Match must have started and cannot be cancelled/postponed.
Response `201`:

```json
{
  "result": {
    "id": 9, "matchId": 12, "winningTeamId": 2,
    "homeScore": "2.00", "awayScore": "1.00",
    "recordedBy": 7, "finalizedAt": "2026-12-14T08:00:00.000Z"
  },
  "settlement": {
    "predictionsSettled": 4,
    "winningPredictions": 2,
    "payoutMultiplier": "2.0",
    "totalPayout": "100.00"
  }
}
```

Invalid winner/score: `422`; not started, cancelled/postponed, or already
settled: `409`; missing match: `404`.

## Predictions

### `POST /api/predictions`

Access: authenticated user. Body:

```json
{ "match_id": 12, "selected_team_id": 2, "credits_used": "25.00" }
```

Response `201`: `{ "prediction": { ...prediction fields... } }`. The service
requires an upcoming scheduled match, a participating team, positive stake
within balance, and no existing prediction by that user for that match.
Insufficient credits, closed match, duplicate: `409`; non-participating team:
`422`; missing match: `404`. The debit, prediction, and ledger entry are atomic.

### `GET /api/predictions/history?page=1&limit=20&status=pending&match_id=12`

Access: authenticated user. Optional status (`pending`, `won`, `lost`, `void`)
and match ID filters.

Response `200`: paginated items with prediction fields plus match/sport/team
names, scores, winner, and schedule.

### `GET /api/predictions/:id`

Access: authenticated owner. Response `200`:
`{ "prediction": { ...history item fields... } }`. Missing or non-owned ID:
`404`.

## Admin

### `GET /api/admin/dashboard/stats`

Access: admin. No body. Response `200`:

```json
{
  "stats": {
    "totalUsers": 120, "totalSports": 4, "totalTeams": 48,
    "totalMatches": 72, "upcomingMatches": 8,
    "completedMatches": 61, "totalPredictions": 425
  }
}
```

Counts are query-time totals; `totalUsers` counts role `user`.

### `GET /api/admin/users?page=1&limit=20&role=user&search=alex`

Access: admin. Optional role `user|admin`, search string up to 100 characters.
Response `200`: paginated safe user objects (`id`, `email`, `name`, `role`,
`virtualCredits`, timestamps). Password hashes are excluded.

### `POST /api/admin/users/:id/credits`

Access: admin. Body requires direction `credit|debit`, positive amount up to two
decimal places, and audit `reason` (3–255 characters).

```json
{ "direction": "credit", "amount": "25.00", "reason": "Virtual balance correction" }
```

Response `201`:

```json
{
  "user": { "id": 42, "email": "alex@example.com", "name": "Alex User", "role": "user", "virtualCredits": "1025.00" },
  "transaction": {
    "id": 18, "transactionType": "admin_adjustment", "direction": "credit",
    "amount": "25.00", "balanceBefore": "1000.00", "balanceAfter": "1025.00",
    "reason": "Virtual balance correction", "performedByUserId": 7
  }
}
```

Insufficient balance or upper-bound violation: `409`; missing user: `404`.
Balance update and ledger row are atomic.

### `GET /api/admin/predictions?page=1&limit=20&status=won&match_id=12&user_id=42`

Access: admin. Optional filters `status`, `match_id`, and `user_id`.
Response `200`: paginated prediction items including the predicting user's ID,
name, and email, plus associated match/sport/team/result fields.

## Validation and operational notes

- Body fields are strict; unexpected keys are rejected.
- Match schedules are UTC `DATETIME`; inputs include a timezone offset and
  future schedules are validated on create/update.
- Admin management is mounted under `/api/admin` behind authentication and
  admin-role middleware.
- No endpoint changes account role, deletes users, updates passwords, or
  performs payment/cash operations.

