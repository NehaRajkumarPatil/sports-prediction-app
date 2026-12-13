# Sports, Teams, and Matches API

All list endpoints return paginated results:

```json
{
  "items": [],
  "pagination": {
    "page": 1,
    "limit": 20,
    "total": 0,
    "totalPages": 0
  }
}
```

`page` defaults to `1`, `limit` defaults to `20`, and `limit` is capped at `100`.
IDs are positive database IDs. All endpoints under `/api/admin` require
`Authorization: Bearer <accessToken>` for a user whose current database role is
`admin`.

## Sports

| Method and path | Access | Behavior |
| --- | --- | --- |
| `GET /api/sports?page=1&limit=20&isActive=true` | Public | List sports; `isActive` is optional. |
| `GET /api/sports/:id` | Public | Sport details and team count. |
| `POST /api/admin/sports` | Admin | Create a sport. |
| `PUT /api/admin/sports/:id` | Admin | Update one or more sport fields. |
| `DELETE /api/admin/sports/:id` | Admin | Delete only if no teams or matches reference it. |

Create/update fields: `name` (1–80 characters), `slug` (lowercase URL-safe
letters, digits, and hyphens; unique), optional nullable `description` (up to
500 characters), and optional `isActive` boolean.

## Teams

| Method and path | Access | Behavior |
| --- | --- | --- |
| `GET /api/teams?page=1&limit=20&sportId=1&isActive=true` | Public | List/filter teams. |
| `GET /api/teams/:id` | Public | Team details, including sport. |
| `POST /api/admin/teams` | Admin | Create a team. |
| `PUT /api/admin/teams/:id` | Admin | Update one or more team fields. |
| `DELETE /api/admin/teams/:id` | Admin | Delete only if no match, prediction, or result references it. |

Create fields: `sportId`, `name` (1–120 characters), `shortName` (1–24
characters), and optional nullable `country` (up to 80 characters), `logoUrl`
(valid URL), and `isActive`. Updates accept any non-empty subset. The database
foreign key validates the sport; unique team names and short names are scoped to
that sport.

## Matches

| Method and path | Access | Behavior |
| --- | --- | --- |
| `GET /api/matches?page=1&limit=20&sportId=1&status=scheduled` | Public | List/filter matches. |
| `GET /api/matches/upcoming?page=1&limit=20&sportId=1` | Public | Future matches whose status is `scheduled`. |
| `GET /api/matches/completed?page=1&limit=20&sportId=1` | Public | Matches with status `completed`. |
| `GET /api/matches/:id` | Public | Match details, participating teams, and any recorded result. |
| `POST /api/admin/matches` | Admin | Schedule a match. |
| `PUT /api/admin/matches/:id` | Admin | Update match details and/or schedule. |
| `PUT /api/admin/matches/:id/status` | Admin | Set a valid match status. |

Create fields: `sportId`, `homeTeamId`, `awayTeamId`, `scheduledAt`, and optional
nullable `venue` and `details`. `scheduledAt` must be a future ISO-8601 datetime
with a timezone offset; it is stored as UTC. Updates accept a non-empty subset,
and any supplied schedule must also be in the future. Both teams must belong to
the selected sport and cannot be the same team.

Valid statuses are `scheduled`, `live`, `completed`, `postponed`, and `cancelled`.
Use the status endpoint to change status; status is not accepted in match create
or update bodies.

## Status codes

- `200 OK`: successful reads and updates.
- `201 Created`: successful create.
- `204 No Content`: successful delete.
- `400 Bad Request`: invalid input, query, path ID, or unsupported status.
- `401 Unauthorized` / `403 Forbidden`: missing/invalid token or non-admin role.
- `404 Not Found`: requested record does not exist.
- `409 Conflict`: unique value conflict or a record is still referenced.
- `422 Unprocessable Entity`: team/sport relationship is invalid.

All database queries use placeholders for user-supplied values. Foreign keys
remain authoritative for preventing deletion of referenced sports and teams.
Prediction operations are not part of this API module.
