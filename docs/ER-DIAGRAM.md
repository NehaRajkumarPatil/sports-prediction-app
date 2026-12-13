# Sports Prediction Application ER Diagram

```mermaid
erDiagram
    USERS {
        bigint id PK
        varchar email UK
        varchar password_hash
        varchar display_name
        enum role
        decimal virtual_credits
        timestamp created_at
        timestamp updated_at
    }

    SPORTS {
        bigint id PK
        varchar name UK
        varchar slug UK
        varchar description
        boolean is_active
        timestamp created_at
        timestamp updated_at
    }

    TEAMS {
        bigint id PK
        bigint sport_id FK
        varchar name
        varchar short_name
        varchar country
        varchar logo_url
        boolean is_active
        timestamp created_at
        timestamp updated_at
    }

    MATCHES {
        bigint id PK
        bigint sport_id FK
        bigint home_team_id FK
        bigint away_team_id FK
        datetime scheduled_at
        enum status
        varchar venue
        bigint created_by FK
        timestamp created_at
        timestamp updated_at
    }

    PREDICTIONS {
        bigint id PK
        bigint user_id FK
        bigint match_id FK
        bigint selected_team_id FK
        decimal credits_used
        enum status
        timestamp created_at
        timestamp updated_at
    }

    CREDIT_TRANSACTIONS {
        bigint id PK
        bigint user_id FK
        bigint prediction_id FK
        bigint performed_by_user_id FK
        enum transaction_type
        enum direction
        decimal amount
        decimal balance_before
        decimal balance_after
        varchar reason
        timestamp created_at
    }

    RESULTS {
        bigint id PK
        bigint match_id FK,UK
        bigint winning_team_id FK
        decimal home_score
        decimal away_score
        bigint recorded_by FK
        timestamp finalized_at
        timestamp created_at
        timestamp updated_at
    }

    SPORTS ||--o{ TEAMS : includes
    SPORTS ||--o{ MATCHES : categorizes
    TEAMS ||--o{ MATCHES : "home team"
    TEAMS ||--o{ MATCHES : "away team"
    USERS o|--o{ MATCHES : schedules
    USERS ||--o{ PREDICTIONS : makes
    MATCHES ||--o{ PREDICTIONS : receives
    TEAMS ||--o{ PREDICTIONS : selected
    USERS ||--o{ CREDIT_TRANSACTIONS : owns
    PREDICTIONS o|--o{ CREDIT_TRANSACTIONS : records
    USERS o|--o{ CREDIT_TRANSACTIONS : administers
    MATCHES ||--o| RESULTS : resolves
    TEAMS o|--o{ RESULTS : wins
    USERS o|--o{ RESULTS : records
```

## Integrity and transaction notes

- Every table uses InnoDB. Foreign keys restrict deletion of records referenced by
  matches, predictions, results, or the credit ledger. User references used only
  for audit attribution become `NULL` if that user is removed.
- Composite foreign keys ensure each match's home and away teams belong to the
  match's sport. The database also rejects a team playing itself.
- A prediction is unique per user and match. The application must additionally
  verify that `selected_team_id` is one of that match's two participating teams,
  and that the match is still open for predictions.
- A result is unique per match; scores are nonnegative decimals. Draws have no
  winning team. The result service must verify that a non-draw winner is one of
  the match's home or away teams and agrees with the final score before marking
  the match complete.
- Store passwords only as adaptive hashes (for example, bcrypt output) in
  `users.password_hash`; never store plaintext passwords.
- To place a prediction, use one MySQL transaction: lock the user's row with
  `SELECT ... FOR UPDATE`, verify the balance and match status, insert the
  prediction, deduct `credits_used`, insert its `prediction_stake` ledger row
  with before/after balances, then commit. Roll back on any failure. A unique
  `(prediction_id, transaction_type)` ledger key prevents duplicate stake or
  refund entries for a prediction. The composite ledger foreign key also ensures
  a transaction's user is the owner of its linked prediction.
- Create users with a zero balance. Any virtual signup-credit grant must update
  the balance and create an `initial_credit` ledger entry atomically. Administrative
  credit changes must also be ledgered. These tables do not model money,
  payments, deposits, withdrawals, or redeemable rewards.
