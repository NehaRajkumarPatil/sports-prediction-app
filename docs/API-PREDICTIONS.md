# Predictions and Virtual Credit Settlement API

These endpoints use virtual credits only. Credits are non-transferable and
non-redeemable; there are no payments, deposits, withdrawals, or real-money
wagers. Amounts are decimal strings in responses to preserve cent precision.

## `POST /api/predictions`

Requires `Authorization: Bearer <accessToken>`.

```json
{
  "match_id": 12,
  "selected_team_id": 4,
  "credits_used": 25.5
}
```

Returns `201 Created` with `{ "prediction": { ... } }`. The match must have
status `scheduled` and a future schedule; the selected team must be one of its
participants. `credits_used` must be positive, have at most two decimal places,
and not exceed the user's available balance. One prediction per user and match
is allowed. The match row is locked, then the user's balance row is locked; the
prediction, debit, and `prediction_stake` ledger entry commit in a single
transaction.

## `GET /api/predictions/history`

Requires authentication. Supports `page` (default `1`), `limit` (default `20`,
maximum `100`), and optional `status` and `match_id` filters. Returns `{ "items":
[...], "pagination": { ... } }` with match, team, stake, and prediction status.

## `GET /api/predictions/:id`

Requires authentication. Returns `{ "prediction": { ... } }` only when the
prediction belongs to the current user. Missing and other users' predictions
both return `404`.

## `GET /api/admin/predictions`

Requires an admin token. Supports pagination and optional `status`, `match_id`,
and `user_id` filters. Includes the predicting user's ID, name, and email.

## `POST /api/admin/matches/:id/result`

Requires an admin token. Records and settles a match in one database transaction.
The match must exist, have started, and not be cancelled or postponed. The
declared winner must be a participating team and must have the higher score.

```json
{
  "winning_team_id": 4,
  "home_score": 2,
  "away_score": 1
}
```

The configured `PREDICTION_PAYOUT_MULTIPLIER` defaults to `2.0`. Payout is the
stake multiplied by that factor as the **total credit payout** (not profit plus
stake), rounded half-up to two decimal places. Correct predictions receive this
credit amount; incorrect predictions receive no refund. Stake deductions are
already recorded as `prediction_stake`; winnings are recorded as
`prediction_payout`.

The match row serializes prediction/settlement changes, and the result insert,
prediction outcome updates, user balance credits, and payout ledger entries
commit together. The unique result-per-match key and payout-per-prediction ledger
key prevent a second settlement or payout. A failure rolls back the entire
settlement.

## Schema migration

The existing ledger enum did not have a payout type and its CHECK constraints
did not allow a payout linked to a prediction. After approval, the minimal
migration added `prediction_payout` and updated those checks; it added no tables
or columns. It is included at
`backend/database/migrations/20261212_add_prediction_payout.sql` and was applied
to the configured database. Fresh databases receive the same definition from
`backend/database/schema.sql`; do not rerun the one-time migration on an already
migrated database.

## Status codes

`201` for prediction/result creation; `200` for reads; `400` for invalid input;
`401` for missing or invalid authentication; `403` for non-admin access; `404`
for missing or non-owned predictions; `409` for duplicate predictions, closed
matches, insufficient credits, or duplicate settlement; `422` for a team that
does not participate or a winner/score mismatch.
