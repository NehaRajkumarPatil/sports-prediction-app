# Authentication API

All request and response bodies use JSON. Passwords are hashed with bcryptjs
before storage. User responses include only `id`, `name`, `email`, `role`,
`virtualCredits`, `createdAt`, and `updatedAt`; they never include the password
hash. Access tokens use HS256 and expire after the configured `JWT_EXPIRES_IN`
(default `1h`). The server reloads the user's role from MySQL for each
authenticated request.

## `POST /api/auth/register`

Request:

```json
{
  "name": "Alex User",
  "email": "alex@example.com",
  "password": "use-a-unique-password"
}
```

Returns `201 Created` with `{ "user": { ... }, "accessToken": "..." }`.
Registration rejects unknown fields, including `role`; public registrations are
always assigned the `user` role. Email is normalized to lowercase. Passwords
must be 8–72 UTF-8 bytes.

Each account starts at zero credits, then receives the amount configured by
`INITIAL_VIRTUAL_CREDITS` (default `1000`). The account creation, balance update,
and matching `initial_credit` ledger entry commit in a single MySQL transaction.
Set the amount to zero to disable the grant. These credits are virtual,
non-transferable, and non-redeemable.

## `POST /api/auth/login`

Request:

```json
{
  "email": "alex@example.com",
  "password": "use-a-unique-password"
}
```

Returns `200 OK` with `{ "user": { ... }, "accessToken": "..." }`.
Incorrect credentials return the same `401 Unauthorized` response.

## `GET /api/users/profile`

Requires `Authorization: Bearer <accessToken>`. Returns `200 OK` with
`{ "user": { ... } }`.

## `PUT /api/users/profile`

Requires `Authorization: Bearer <accessToken>`. Supply one or both permitted
fields; the request body may not contain role or credit fields.

```json
{
  "name": "Alex Updated",
  "email": "alex.updated@example.com"
}
```

Returns `200 OK` with `{ "user": { ... } }`. Duplicate email returns `409
Conflict`. The `/api/admin` route namespace requires a valid token and a current
database role of `admin`.

## Error responses

Validation errors return `400`; missing/invalid credentials or tokens return
`401`; non-admin access returns `403`; duplicate email returns `409`; unexpected
server errors return `500` (generic text in production). Errors use
`{ "error": "..." }`; validation responses may also include a `details` array.

## Local configuration and tests

Set `JWT_SECRET` to a cryptographically random value of at least 32 bytes and
configure `INITIAL_VIRTUAL_CREDITS` in `backend/.env`. The example config defaults
to `1000`. Generate a secret with
`node -e "console.log(require('node:crypto').randomBytes(48).toString('base64url'))"`.
Run `npm test` from `backend/` to exercise the MySQL-backed registration, login,
profile, validation, and authorization flows. The integration test creates and
removes only its own uniquely named test account and its ledger entry.
