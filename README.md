# Sports Prediction Application

A React/Vite frontend and Express/MySQL API for sports predictions using virtual
credits only. Credits are a non-redeemable simulation; there are no deposits,
withdrawals, payment processing, or real-money wagering.

## What is implemented

- User registration, login, JWT authentication, profile, and virtual-credit balance.
- Sports, teams, match scheduling, prediction history, completed-match results,
  and match details.
- Atomic prediction debits and result settlement with a fixed virtual payout.
- Admin dashboard, user and credit management, sports/team/match CRUD, results,
  and prediction reports.
- MySQL TLS configuration, versioned database migration, API references, and
  backend integration tests.

## Project layout

```text
backend/
  database/
    migrations/              Versioned schema upgrades
    schema.sql               Initial InnoDB schema
    seed.sql                 Idempotent demo sports, teams, matches, and results
  scripts/                   Demo data and admin provisioning commands
  src/
    config/                  Environment and MySQL pool configuration
    controllers/             HTTP handlers
    middleware/               Authentication, authorization, validation, errors
    routes/                  API route registration
    services/                Business logic and transactions
    validators/              Request schemas
  tests/                     Unit and MySQL integration tests
frontend/
  src/
    components/               Shared user/admin UI
    context/                  Authentication state
    pages/                    Auth, user dashboard/profile/results/details, admin console
    routes/                   Protected client routes
    services/                 Axios API clients
docs/                          API and database documentation
```

## Requirements

- Node.js 20 or newer and npm.
- MySQL 8.0.16 or newer (InnoDB and enforced `CHECK` constraints).
- A MySQL account with permission to create/alter the application schema and
  write application data.

## Local setup

1. Create the database if needed:

   ```sql
   CREATE DATABASE sports_prediction_app
     CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;
   ```

2. From the project root, install the schema in a new database. For an existing
   database, do not drop or recreate tables; apply only migrations that have not
   already been applied.

   ```powershell
   mysql -u root -p sports_prediction_app
   ```

   For a TLS-enabled server, provide its trusted CA to the MySQL client, for
   example `mysql --ssl-mode=VERIFY_CA --ssl-ca="C:\path\to\trusted-ca.pem"
   --host=<db-host> --user=<db-user> -p sports_prediction_app`. Use
   `VERIFY_IDENTITY` when the certificate matches the hostname. For a local
   hostname-mismatched certificate, independently verify the CA fingerprint
   before using `VERIFY_CA`.

   At the MySQL prompt:

   ```text
   SOURCE backend/database/schema.sql;
   EXIT;
   ```

   The initial schema includes the current credit-settlement structures. For an
   older existing schema, apply
   `backend/database/migrations/20261212_add_prediction_payout.sql` exactly once
   if it has not already been applied.

3. Configure the API environment:

   ```powershell
   cd backend
   if (-not (Test-Path .env)) { Copy-Item .env.example .env }
   ```

   Set `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`, and a random
   `JWT_SECRET` of at least 32 bytes. Example secret generation:

   ```powershell
   node -e "console.log(require('node:crypto').randomBytes(48).toString('base64url'))"
   ```

   Set `DB_SSL_CA` to a trusted CA PEM file. For a private/local CA, also set
   `DB_SSL_CA_SHA256` to its independently verified SHA-256 fingerprint.
   Certificate-chain validation remains enabled. Keep
   `DB_SSL_VERIFY_IDENTITY=true` when the certificate matches `DB_HOST`; set it
   to `false` only for a hostname-mismatched certificate whose CA fingerprint
   is pinned. Never enable `allowPublicKeyRetrieval` or disable certificate
   validation.

4. Create the sample fixtures:

   ```powershell
   npm.cmd run db:seed
   ```

   This is safe to rerun: it adds missing sample records without changing
   existing sports, teams, matches, or results. It creates Football, Cricket,
   and Basketball fixtures, with two upcoming and two completed matches per
   sport and results for completed matches. These are illustrative demo scores,
   not official or live sports data. No users, passwords, credits, or
   transactions are seeded.

5. (Optional) Configure a demo admin through environment variables in
   `backend/.env`:

   ```text
   DEMO_ADMIN_NAME=<display name>
   DEMO_ADMIN_EMAIL=<unique email>
   DEMO_ADMIN_PASSWORD=<unique random password, 16-72 bytes>
   ```

   Then run:

   ```powershell
   npm.cmd run admin:ensure-demo
   ```

   The command hashes the password and creates an admin with zero virtual
   credits. It never prints credentials or promotes an existing user. Rerunning
   it is safe only when the configured email is already an admin and the
   configured password matches. Do not use a shared or default password.

6. Start the API and frontend in separate terminals:

   ```powershell
   # Terminal 1
   cd backend
   npm.cmd install
   npm.cmd run dev
   ```

   ```powershell
   # Terminal 2
   cd frontend
   if (-not (Test-Path .env)) { Copy-Item .env.example .env }
   npm.cmd install
   npm.cmd run dev
   ```

   Open `http://localhost:5173`. The Vite development server proxies `/api` to
   `http://localhost:5000` by default. Override that target with
   `VITE_DEV_API_PROXY_TARGET` if the API runs on another host or port.
   `VITE_API_BASE_URL` defaults to `/api`.

## Tests and checks

Run from the relevant project directory:

```powershell
cd backend
npm.cmd test
```

The backend tests include MySQL-backed registration/profile, admin, sports/team/
match, prediction/settlement, and demo-admin provisioning workflows. Configure
a dedicated test database and its TLS environment before running them; the
integration tests write and clean up uniquely named fixtures. Never point tests
at a production database.

```powershell
cd frontend
npm.cmd run lint
npm.cmd run build
```

## Production deployment preparation

1. Provision MySQL and apply the initial schema or the required unapplied
   migrations. Back up existing data before any migration.
2. Configure backend secrets through the hosting provider's secret manager,
   not committed files. Set `NODE_ENV=production`, `PORT`, a strong `JWT_SECRET`,
   `DB_*`, and `DB_SSL_CA`. Production startup requires an HTTPS `FRONTEND_URL`
   and a configured MySQL CA. Set `DB_SSL_CA_SHA256` for a private CA.
3. Build the frontend with a production API URL. For a same-origin reverse
   proxy, use `VITE_API_BASE_URL=/api`; for a separate API origin, use
   `VITE_API_BASE_URL=https://<api-host>/api`. This variable is embedded at
   build time. Configure `FRONTEND_URL` to the exact HTTPS frontend origin so
   the API CORS allowlist matches it.
4. Serve the frontend production `dist/` output over HTTPS and route `/api` to
   the Express service. Configure TLS termination, DNS, health checks, process
   supervision, logging, backups, and firewall rules with the hosting provider.
5. Seed demo fixtures only if wanted. Provision an admin through the one-off
   `npm.cmd run admin:ensure-demo` command with unique secrets, then remove the
   provisioning variables from the runtime environment.

No staging or production deployment is included or claimed by this repository.
Hosting-provider selection, database provisioning, secret configuration,
domain/DNS, TLS certificates, and deployment verification still require the
operator.

## API and schema references

- [Authentication](./docs/API-AUTH.md)
- [Sports, teams, and matches](./docs/API-MANAGEMENT.md)
- [Predictions and virtual-credit settlement](./docs/API-PREDICTIONS.md)
- [Admin APIs](./docs/API-ADMIN.md)
- [ER diagram](./docs/ER-DIAGRAM.md)
