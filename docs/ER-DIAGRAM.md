
# Sports Prediction Application ER Diagram

This diagram is based on the checked-in [`backend/database/schema.sql`](../backend/database/schema.sql). Column types, keys, indexes, and database compatibility notes are documented in [Database Architecture](./DATABASE.md).

## Entity Relationship Diagram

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
        bigint_unsigned match_id FK, UK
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

## Important Constraints

- Composite foreign keys enforce that both match teams belong to the match's selected sport.
- A prediction is unique per user/match. The application additionally verifies that the selected team participates in that match.
- A result is unique per match. The service checks that the winner belongs to the match and has the higher score.
- Transaction rows identify virtual-credit balance changes. A prediction-linked transaction must reference a prediction owned by the same user.
- Deletions of referenced sports, teams, matches, users, predictions, and ledger owners are restricted. Optional creator/recorder references use `SET NULL`.
- The checked-in schema defines `CHECK` constraints. A previous read-only TiDB inspection found check enforcement disabled. Verify TiDB configuration before depending on those rules.

## Database Verification Note

The diagram represents the intended database schema defined in the checked-in SQL file.

A previous inspection using a locally configured TiDB connection returned no visible table rows. However, deployed public API endpoints returned application records during the December 14, 2026 verification.

The earlier local inspection does not establish that the deployed database is empty or that its schema is missing. The deployed database target, schema installation, and constraint enforcement still require direct authorized verification.

Refer to [Database Architecture](./DATABASE.md) and [Deployment Documentation](./DEPLOYMENT.md) for additional details.
