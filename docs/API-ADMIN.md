# Admin Dashboard API

Every `/api/admin` endpoint requires a valid JWT belonging to an account whose
current database role is `admin`. Existing management and prediction routes are
documented in [API-MANAGEMENT.md](./API-MANAGEMENT.md) and
[API-PREDICTIONS.md](./API-PREDICTIONS.md).

## Dashboard statistics

`GET /api/admin/dashboard/stats` returns totals for regular registered users,
sports, teams, matches, upcoming scheduled matches, completed matches, and
predictions.

```json
{
  "stats": {
    "totalUsers": 120,
    "totalSports": 4,
    "totalTeams": 48,
    "totalMatches": 72,
    "upcomingMatches": 8,
    "completedMatches": 61,
    "totalPredictions": 425
  }
}
```

Upcoming means `status = scheduled` and the stored UTC schedule is not in the
past. `totalUsers` counts role `user`, not administrator accounts.

## User listing

`GET /api/admin/users?page=1&limit=20&role=user&search=alex` returns paginated
safe account fields: ID, name, email, role, virtual-credit balance, and
timestamps. `role` and `search` are optional; search matches the display name
and email. Password hashes are never returned.

## Audited virtual-credit adjustment

`POST /api/admin/users/:id/credits` accepts a positive amount (maximum two
decimal places), a direction, and a required audit reason.

```json
{
  "direction": "credit",
  "amount": "25.00",
  "reason": "Approved virtual-credit correction"
}
```

`direction` is either `credit` or `debit`. The account balance row is locked,
the new balance is validated against zero and the `DECIMAL(12,2)` limit, and the
balance update plus `admin_adjustment` ledger entry commit in a single MySQL
transaction. The response includes the updated safe user and ledger record.
Insufficient balance or an overflow returns `409 Conflict`. Adjustments are
virtual simulation credits only; they are not transferable or redeemable and do
not represent deposits, withdrawals, payments, or prizes.

## Admin UI feature coverage

The frontend dashboard consumes the statistics and account APIs above plus the
existing sports, teams, matches, result-settlement, and prediction-report APIs.
There is no backend endpoint to change account roles or deactivate/delete an
account, so those account-management actions are intentionally not offered.
