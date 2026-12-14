# Database Architecture

## Source of truth and observed deployment state

The intended schema is defined in
[`backend/database/schema.sql`](../backend/database/schema.sql). There is one
versioned file in `backend/database/migrations/`:
`20261212_add_prediction_payout.sql`.

The repository also contains `sports_prediction_backup.sql` and
`sports_prediction_tidb.sql` snapshots. Their DDL defines the same seven table
names, but the inspected TiDB snapshot omits the
`chk_credit_transactions_prediction_link` check found in the current schema
and backup snapshot. These are SQL dumps, not migration scripts: they contain
`DROP TABLE` statements and data inserts. Do not execute them directly against
an existing database. Compare their definitions with live `SHOW CREATE TABLE`
output before planning any import.

The schema below describes the checked-in definition, not an assertion that all
tables currently exist on every database. A read-only catalog query on the
configured TiDB Cloud database previously found zero base tables. The local
MySQL service was reachable, but a strict-TLS catalog connection failed, so its
schema and data could not be verified. Recheck both before cutover.

## Tables and columns

All IDs are `BIGINT UNSIGNED AUTO_INCREMENT`; all tables use InnoDB-compatible
DDL, `utf8mb4`, and `utf8mb4_0900_ai_ci`. Unless noted, timestamps are
`TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP`, with `updated_at` automatically
refreshed on update.

### `users`

| Column | Type / default | Constraints / purpose |
| --- | --- | --- |
| `id` | `BIGINT UNSIGNED AUTO_INCREMENT` | Primary key. |
| `email` | `VARCHAR(254)` | Required; unique; login identifier. |
| `password_hash` | `VARCHAR(255)` | Required bcrypt hash; never plaintext. |
| `display_name` | `VARCHAR(100)` | Required user-facing name. |
| `role` | `ENUM('user','admin')` default `user` | Required access role. |
| `virtual_credits` | `DECIMAL(12,2)` default `0.00` | Required; intended nonnegative. |
| `created_at`, `updated_at` | `TIMESTAMP` | Creation/update audit times. |

Keys: `PRIMARY(id)`, `UNIQUE(email)`, index `(role, created_at)`. Check:
`virtual_credits >= 0.00`.

### `sports`

| Column | Type / default | Constraints / purpose |
| --- | --- | --- |
| `id` | `BIGINT UNSIGNED AUTO_INCREMENT` | Primary key. |
| `name` | `VARCHAR(80)` | Required; unique. |
| `slug` | `VARCHAR(80)` | Required; unique URL-safe key. |
| `description` | `VARCHAR(500)` | Nullable description. |
| `is_active` | `BOOLEAN` default `TRUE` | Whether category is active. |
| `created_at`, `updated_at` | `TIMESTAMP` | Audit times. |

Keys: unique `name`, unique `slug`, index `(is_active, name)`.

### `teams`

| Column | Type / default | Constraints / purpose |
| --- | --- | --- |
| `id` | `BIGINT UNSIGNED AUTO_INCREMENT` | Primary key. |
| `sport_id` | `BIGINT UNSIGNED` | Required FK to `sports.id`. |
| `name` | `VARCHAR(120)` | Required; unique within sport. |
| `short_name` | `VARCHAR(24)` | Required; unique within sport. |
| `country` | `VARCHAR(80)` | Nullable country/region. |
| `logo_url` | `VARCHAR(2048)` | Nullable logo URL. |
| `is_active` | `BOOLEAN` default `TRUE` | Active flag. |
| `created_at`, `updated_at` | `TIMESTAMP` | Audit times. |

Keys: unique `(sport_id,name)`, unique `(sport_id,short_name)`, unique
`(sport_id,id)` for composite references, index `(sport_id,is_active,name)`.
`fk_teams_sport` restricts sport updates/deletes.

### `matches`

| Column | Type / default | Constraints / purpose |
| --- | --- | --- |
| `id` | `BIGINT UNSIGNED AUTO_INCREMENT` | Primary key. |
| `sport_id` | `BIGINT UNSIGNED` | Required FK to `sports.id`. |
| `home_team_id`, `away_team_id` | `BIGINT UNSIGNED` | Required team references in the same sport. |
| `scheduled_at` | `DATETIME` | Required UTC schedule. |
| `status` | `ENUM('scheduled','live','completed','postponed','cancelled')` default `scheduled` | Required lifecycle status. |
| `venue` | `VARCHAR(160)` | Nullable venue. |
| `details` | `TEXT` | Nullable description. |
| `created_by` | `BIGINT UNSIGNED` | Nullable creator FK to `users.id`. |
| `created_at`, `updated_at` | `TIMESTAMP` | Audit times. |

Keys: primary `id`; unique `(id,home_team_id)` and `(id,away_team_id)`; indexes
`(sport_id,status,scheduled_at)`, `(status,scheduled_at)`, `home_team_id`,
`away_team_id`, and `created_by`. Foreign keys reference sport and composite
`teams(sport_id,id)` for both participants, ensuring each belongs to that sport.
Creator deletion sets `created_by` to `NULL`. Check: home and away teams differ.

### `predictions`

| Column | Type / default | Constraints / purpose |
| --- | --- | --- |
| `id` | `BIGINT UNSIGNED AUTO_INCREMENT` | Primary key. |
| `user_id` | `BIGINT UNSIGNED` | Required FK to `users.id`. |
| `match_id` | `BIGINT UNSIGNED` | Required FK to `matches.id`. |
| `selected_team_id` | `BIGINT UNSIGNED` | Required FK to `teams.id`; application verifies participation. |
| `credits_used` | `DECIMAL(12,2)` | Required positive virtual stake. |
| `status` | `ENUM('pending','won','lost','void')` default `pending` | Prediction outcome. |
| `created_at`, `updated_at` | `TIMESTAMP` | Audit times. |

Keys: primary `id`, unique `(user_id,match_id)`, unique `(id,user_id)` for
ledger ownership reference, indexes `(match_id,status)`, `(user_id,created_at)`,
and `selected_team_id`. Check: stake greater than zero. User, match, and team
deletions are restricted.

### `credit_transactions`

| Column | Type / default | Constraints / purpose |
| --- | --- | --- |
| `id` | `BIGINT UNSIGNED AUTO_INCREMENT` | Primary key. |
| `user_id` | `BIGINT UNSIGNED` | Required owner FK to `users.id`. |
| `prediction_id` | `BIGINT UNSIGNED NULL` | Nullable prediction link; composite owner FK. |
| `performed_by_user_id` | `BIGINT UNSIGNED NULL` | Nullable admin/auditor FK to `users.id`. |
| `transaction_type` | ENUM | `initial_credit`, `prediction_stake`, `admin_adjustment`, `prediction_refund`, `prediction_payout`. |
| `direction` | `ENUM('credit','debit')` | Required ledger direction. |
| `amount` | `DECIMAL(12,2)` | Required positive amount. |
| `balance_before`, `balance_after` | `DECIMAL(12,2)` | Required recorded balances. |
| `reason` | `VARCHAR(255)` | Nullable audit reason. |
| `created_at` | `TIMESTAMP` | Ledger creation time. |

Keys: unique `(prediction_id,transaction_type)`; indexes `(user_id,created_at)`
and `performed_by_user_id`. Checks constrain positive amount, nonnegative
balances, balance delta, type/direction, and whether a prediction link is
required. The prediction-owner composite FK points to
`predictions(id,user_id)`. Audit-user deletion sets `performed_by_user_id` to
`NULL`; user/prediction deletion is restricted.

### `results`

| Column | Type / default | Constraints / purpose |
| --- | --- | --- |
| `id` | `BIGINT UNSIGNED AUTO_INCREMENT` | Primary key. |
| `match_id` | `BIGINT UNSIGNED` | Required FK to `matches.id`; unique, one result per match. |
| `winning_team_id` | `BIGINT UNSIGNED NULL` | Nullable FK to `teams.id`; `NULL` for draw. |
| `home_score`, `away_score` | `DECIMAL(8,2)` | Required final scores. |
| `recorded_by` | `BIGINT UNSIGNED NULL` | Nullable FK to the recording user/admin. |
| `finalized_at` | `TIMESTAMP` | Defaults to current time. |
| `created_at`, `updated_at` | `TIMESTAMP` | Audit times. |

Indexes: unique `match_id`, `winning_team_id`, `recorded_by`. Checks require
nonnegative scores and winner/null consistency with a draw or non-draw. Service
logic additionally verifies the winner is a participating team and matches the
higher score. Deleting the recording user sets `recorded_by` to `NULL`.

## Relationship diagram

```mermaid
erDiagram
    USERS {
        bigint_unsigned id PK
        varchar email UK
        varchar password_hash
        varchar display_name
        enum role
        decimal virtual_credits
        timestamp created_at
        timestamp updated_at
    }
    SPORTS {
        bigint_unsigned id PK
        varchar name UK
        varchar slug UK
        varchar description
        boolean is_active
        timestamp created_at
        timestamp updated_at
    }
    TEAMS {
        bigint_unsigned id PK
        bigint_unsigned sport_id FK
        varchar name
        varchar short_name
        varchar country
        varchar logo_url
        boolean is_active
        timestamp created_at
        timestamp updated_at
    }
    MATCHES {
        bigint_unsigned id PK
        bigint_unsigned sport_id FK
        bigint_unsigned home_team_id FK
        bigint_unsigned away_team_id FK
        datetime scheduled_at
        enum status
        varchar venue
        text details
        bigint_unsigned created_by FK
        timestamp created_at
        timestamp updated_at
    }
    PREDICTIONS {
        bigint_unsigned id PK
        bigint_unsigned user_id FK
        bigint_unsigned match_id FK
        bigint_unsigned selected_team_id FK
        decimal credits_used
        enum status
        timestamp created_at
        timestamp updated_at
    }
    CREDIT_TRANSACTIONS {
        bigint_unsigned id PK
        bigint_unsigned user_id FK
        bigint_unsigned prediction_id FK
        bigint_unsigned performed_by_user_id FK
        enum transaction_type
        enum direction
        decimal amount
        decimal balance_before
        decimal balance_after
        varchar reason
        timestamp created_at
    }
    RESULTS {
        bigint_unsigned id PK
        bigint_unsigned match_id FK_UK
        bigint_unsigned winning_team_id FK
        decimal home_score
        decimal away_score
        bigint_unsigned recorded_by FK
        timestamp finalized_at
        timestamp created_at
        timestamp updated_at
    }
    SPORTS ||--o{ TEAMS : has
    SPORTS ||--o{ MATCHES : categorizes
    TEAMS ||--o{ MATCHES : home
    TEAMS ||--o{ MATCHES : away
    USERS o|--o{ MATCHES : creates
    USERS ||--o{ PREDICTIONS : makes
    MATCHES ||--o{ PREDICTIONS : receives
    TEAMS ||--o{ PREDICTIONS : selected
    USERS ||--o{ CREDIT_TRANSACTIONS : owns
    PREDICTIONS o|--o{ CREDIT_TRANSACTIONS : referenced_by
    USERS o|--o{ CREDIT_TRANSACTIONS : performs
    MATCHES ||--o| RESULTS : has
    TEAMS o|--o{ RESULTS : wins
    USERS o|--o{ RESULTS : records
```

## Application integrity rules

- Prediction stake debit, prediction row, and ledger record are transactional;
  match and balance rows are locked.
- Settlement result, outcomes, winner credit adjustments, ledger entries, and
  completed status are committed together.
- Duplicate predictions are prevented by a unique key; duplicate settlement
  by unique result and payout ledger constraints.
- Every balance adjustment is virtual and ledgered.
- Database `CHECK` clauses are present in the SQL source. The observed TiDB
  session and global setting `tidb_enable_check_constraint` was `OFF`; confirm
  and resolve this before relying on database enforcement. API/service
  validation remains present but is not a replacement for a deliberate
  database integrity policy.

## Migration compatibility and sequencing

TiDB 8.5.3-serverless was observed for the configured database. The MySQL 8
collation `utf8mb4_0900_ai_ci` is available there; TiDB foreign keys are
generally available from v8.5. `ENGINE=InnoDB` is accepted as compatibility
metadata. `AUTO_INCREMENT` IDs need not be gapless/sequential.

The destination catalog was observed empty. Before applying schema, verify
current state again and decide how to enforce checks in TiDB. Apply the current
`schema.sql` to an empty target only. The one migration alters an existing
`credit_transactions` table; it is not an initial-schema installer and should
not be applied on top of a fresh schema that already includes the payout enum.
The checked-in TiDB SQL snapshot is not proof of the live schema and has the
check-constraint drift noted above.

For data transfer, pause writes and take a consistent snapshot; copy in this
order: `sports` and `users`, `teams`, `matches`, `predictions`, `results`, then
`credit_transactions`. Preserve IDs, timestamps, stored balances, all ledger
rows, scores, statuses, and hashed passwords. Validate counts and foreign-key
relationships before cutover. See [Deployment Guide](./DEPLOYMENT.md) for
pre-cutover checks.

