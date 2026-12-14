# Deployment Guide

## Existing deployment and verification status

The following deployment URLs were supplied by the operator and checked with
read-only public requests on 2026-12-14:

| Component | Deployment | Verification performed | What this does not prove |
| --- | --- | --- | --- |
| Frontend | [sports-prediction-app-lilac.vercel.app](https://sports-prediction-app-lilac.vercel.app) | Page HTML loaded and referenced the built application assets. | Does not verify authenticated pages, all UI workflows, build settings, or deployment configuration in the Vercel console. |
| Backend | [sports-prediction-api-rs86.onrender.com](https://sports-prediction-api-rs86.onrender.com) | `/api/health` returned `status: ok`, service identifier, and `databaseConfigured: true`. Public sports, teams, matches, and completed-match reads returned data. | Health reports environment configuration presence; it does not itself query the database. Public reads prove the deployed API can read data but do not disclose the configured database host/product or prove every write/settlement workflow. |
| Database | TiDB Cloud, per operator | Deployed API read endpoints returned persisted sports/match records. | Direct inspection of the Render database connection/schema and production CHECK enforcement was not available from public endpoints. |

Observed public API list totals at verification time: 5 sports, 14 teams, 15
matches, and 8 completed matches. These are point-in-time values and may change.

The configured backend `.env` TiDB connection previously returned zero visible
table rows from its selected schema's `information_schema.tables` query. That
observation is scoped to the local backend environment and account used for
that query; it is **not evidence that the production database is empty**. The
deployed public API returning records confirms that the deployed service has
access to populated application data.

The discrepancy is not conclusively explained. Plausible causes to verify
without changing data include:

- Render's `DB_HOST`/`DB_NAME` differs from the local backend `.env` target.
- The local database account can connect/select the schema but cannot see its
  table metadata (table visibility is privilege-scoped).
- The local `.env` points to another TiDB cluster/schema than the deployed
  service.
- The schema/account state changed between the catalog inspection and the
  public API check.

Do not reset or recreate any database based on the earlier zero-row result.
Compare the non-secret target identity (cluster/host and schema) and effective
table privileges in the Render and local configurations through their secure
administrative interfaces. Never disclose credential values. A direct
production catalog check requires authorized read-only access to the Render
database account.

## Environment variable inventory

Set sensitive values through local untracked `.env` files for development and
the provider secret manager for deployment. Do not commit credentials.

### Backend

| Variable | Purpose |
| --- | --- |
| `NODE_ENV` | Runtime mode; use `production` for hosted API. |
| `PORT` | Express listening port; use Render's assigned port. |
| `FRONTEND_URL` | Exact allowed frontend origin for CORS; production validation requires HTTPS origin. |
| `JWT_SECRET` | HS256 signing secret, at least 32 bytes. |
| `JWT_EXPIRES_IN` | JWT expiration duration; code default is `1h`. |
| `INITIAL_VIRTUAL_CREDITS` | Initial simulation credit grant; default is 1000. |
| `PREDICTION_PAYOUT_MULTIPLIER` | Total payout multiplier; default is 2.0. |
| `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME` | Database connection settings. |
| `DB_SSL_CA` | Trusted database CA file path. Relative paths resolve from backend directory. |
| `DB_SSL_CA_SHA256` | Optional SHA-256 pin for private/local CA. |
| `DB_SSL_VERIFY_IDENTITY` | Defaults true; false requires a configured CA fingerprint. |
| `DEMO_ADMIN_NAME`, `DEMO_ADMIN_EMAIL`, `DEMO_ADMIN_PASSWORD` | Optional one-off demo-admin provisioning inputs; remove from steady-state runtime after provisioning. |

### Frontend

| Variable | Purpose |
| --- | --- |
| `VITE_API_BASE_URL` | API base URL embedded at build; use `/api` with same-origin proxy or the Render HTTPS API URL with `/api`. |
| `VITE_DEV_API_PROXY_TARGET` | Development-only Vite proxy target; not a production API setting. |

Frontend Vite variables are public build-time values. Never place secrets in
`VITE_*` variables.

## Existing Vercel frontend

1. Import the project and set the Vercel project Root Directory to `frontend`.
   The existing `frontend/vercel.json` rewrites SPA paths to `/`; verify this
   behavior with the deployed application and its static assets.
2. Set build command `npm run build` and output directory `dist`.
3. Set `VITE_API_BASE_URL` to the final Render API origin with `/api` (example
   format: `https://<render-service>.onrender.com/api`).
4. Configure any required SPA fallback/rewrite for React Router deep links and
   redeploy.
5. Set the exact deployed Vercel origin as backend `FRONTEND_URL`.
6. Verify `/login`, `/register`, `/dashboard`, `/results`, `/profile`, and admin
   routes refresh correctly; admin paths require an admin session.

Live URL: https://sports-prediction-app-lilac.vercel.app

Verified only for public page delivery during this review. Admin/user
authenticated workflows and Vercel project settings require separate
verification.

## Existing Render backend

1. Create a Node web service with Root Directory `backend`.
2. Build command: `npm install`. Start command: `npm start`.
3. Set backend variables in Render's environment UI. Configure the database
   hostname/port/account/database and keep `JWT_SECRET` and DB password in the
   secret manager.
4. Attach the trusted TiDB CA as a Render secret file or another protected
   mounted file and set `DB_SSL_CA` to that file path. Keep certificate-chain
   verification on; use hostname verification unless provider certificate
   requirements justify a pinned-CA exception.
5. Ensure the TiDB schema and required constraints exist before routing traffic.
   Current read-only inspection found no base tables in the configured TiDB
   catalog and found `tidb_enable_check_constraint` disabled; resolve and verify
   both before deployment.
6. Configure a health check at `/api/health`, understanding that the current
   handler reports configuration presence and does not execute a database
   probe.
7. Deploy, inspect logs for startup success (without exposing secrets), and
   manually verify DB connectivity and workflows.

Live URL: https://sports-prediction-api-rs86.onrender.com

Verified during this review: health endpoint and public sports, teams, matches,
and completed-match read endpoints returned responses. No production writes,
auth workflow, prediction, credit adjustment, or settlement were attempted.
The Render environment and exact TiDB target were not inspected.

## Local setup

See the exact PowerShell install/run steps in the repository
[README](../README.md). Local defaults: API port 5000 and frontend port 5173.
Configure `backend/.env` and `frontend/.env` from the respective `.env.example`
files without committing local environment files. A trusted CA must be
available at the configured backend path for TLS connections.

## TiDB schema and data migration precautions

- Confirm source and destination database names and credentials independently;
  do not paste secret values into reports.
- An earlier local-configured catalog query returned no visible table rows, but
  the deployed API currently returns data. Do not interpret that query as
  evidence of an empty production database. Establish whether the local
  environment and Render point to the same TiDB cluster/schema/account; check
  metadata privileges before any DDL.
- Repository SQL dump snapshots include destructive `DROP TABLE` statements;
  they are not safe to run directly against an existing database. The TiDB
  snapshot also differs from the checked-in schema in a credit-ledger CHECK
  definition.
- Do not apply `schema.sql` to a nonempty database; `CREATE TABLE IF NOT EXISTS`
  does not migrate existing definitions.
- The historical payout migration is only for the older ledger definition.
  Current schema already has payout support; do not run the old ALTER migration
  on a fresh current schema.
- Confirm TiDB CHECK enforcement before depending on schema CHECK rules. A
  read-only query on the previously configured TiDB connection observed
  `tidb_enable_check_constraint` as `OFF` at both session and global scope.
- Current application safeguards include strict Zod validation (positive
  prediction stake, decimal precision/ranges, nonnegative score input, future
  schedule format), service-level checks for selected/winning team membership,
  score/winner consistency, open-match state, and credit balance/limits. The
  prediction and settlement services use database transactions and row locks;
  unique keys prevent duplicate user/match predictions and duplicate result or
  payout ledger records. These application checks reduce invalid API writes but
  do not replace database CHECK enforcement for direct SQL or other writers.
- Establish local source TLS/connectivity, compare source `SHOW CREATE TABLE`
  with checked-in schema, inventory migration state, and create a verified
  backup before any transfer.
- For data movement, pause writes or use a consistent snapshot/CDC workflow.
  Migrate in FK order: sports and users; teams; matches; predictions; results;
  credit transactions. Preserve primary keys and all balances/ledger history.
- Verify row counts, IDs, orphan references, unique constraints, balances,
  transaction totals, results, and timestamps before cutover.
- Run integration tests only against a separate disposable test database; the
  suite writes and deletes test rows.

## Production verification and remaining release checklist

- [x] Confirmed supplied public frontend and backend URLs respond.
- [x] Confirmed backend health and public read APIs respond with application data.
- [ ] Confirm Render and local environment target identities match intended TiDB cluster/schema.
- [ ] Confirm production database account has expected schema/table privileges.
- [ ] Confirm TLS CA load and server/hostname verification in Render settings/runtime.
- [ ] Verify actual deployed TiDB schema and CHECK-constraint enforcement using authorized read-only catalog access.
- [ ] Verify authenticated login/profile, prediction debit, credit adjustment, and settlement in a controlled staging/test environment.
- [ ] Verify CORS, React Router deep links, and browser API origin.
- [ ] Configure backups, monitoring/logging, database least-privilege access,
      and rollback procedure.
- [ ] Confirm no `.env`, private keys, or credentials are included in deploy
      artifacts or Git.

