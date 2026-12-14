# Testing Documentation – Matchday

## 1. Test Approach

The Matchday application uses a combination of automated backend tests, frontend quality checks, local browser smoke tests, and public deployment verification.

The backend uses Node.js's built-in test runner (`node --test`). Integration tests use MySQL-compatible database access and create and clean up temporary records. These tests must target a dedicated non-production database.

No frontend component-test runner is currently defined in the frontend package. UI verification described below consists of browser smoke tests previously performed against the local Vite frontend and Express backend.

Public deployment checks were also performed against the deployed Vercel frontend and Render backend. These checks covered frontend delivery, backend health, and public API reads. They did not verify all authenticated or database-write workflows in the deployed environment.

## 2. Existing Automated Test Cases

| Test Case | Expected Result | Actual Result |
|---|---|---|
| Admin dashboard, user list, and virtual-credit adjustments | Admin-only access, valid statistics and user-list responses, and consistent balance and ledger updates. | **Passed** – 1 integration test. |
| Admin user query and credit adjustment validation | Defaults and filters accepted; invalid amounts and missing audit reasons rejected. | **Passed** – 2 unit tests. |
| Admin authorization middleware | Regular users denied access; administrators permitted. | **Passed** – 1 unit test. |
| Registration, login, profile, role rejection, and authentication validation | Safe user responses, initial credit ledger behavior, duplicate registration rejection, valid login and profile update, and invalid role/token rejection. | **Passed** – 1 MySQL integration test. |
| Environment-driven demo-admin provisioning | Correct creation and idempotent provisioning; existing regular users are not promoted. | **Passed** – 1 MySQL integration test. |
| Sports, teams, and matches management | Correct read/write permissions, validation, relationship checks, and management workflows. | **Passed** – 1 MySQL integration test. |
| Prediction debit and match settlement | Transactional stake deduction, settlement, payout ledger creation, and prevention of repeat payouts. | **Passed** – 1 MySQL integration test. |

### Backend Test Summary

| Result | Count |
|---|---:|
| Passed | 8 |
| Failed | 0 |
| Skipped | 0 |
| Total | 8 |

**Last recorded backend suite result: 8 tests passed, 0 failed, 0 skipped.**

This result is historical and was not rerun as part of the documentation update.

## 3. Frontend Quality Checks

The following frontend checks were previously completed successfully.

| Check | Expected Result | Actual Result |
|---|---|---|
| Frontend lint | No lint errors. | **Passed** |
| Production build | Vite successfully generates production assets. | **Passed** – 2,305 modules transformed. |

Commands used:

```powershell
npm.cmd run lint
npm.cmd run build
```

These commands were previously verified successful and were not rerun as part of this documentation update.

## 4. Local Browser Smoke Testing

The following UI workflows were previously tested against the local Vite frontend and Express API.

| Test Case | Expected Result | Actual Result |
|---|---|---|
| Profile edit UI | User can edit their profile through the existing API, and the visible username is synchronized. | **Passed** – prior local browser smoke test. |
| Completed-results UI | Completed match scores and results load correctly from the API. | **Passed** – prior local browser smoke test. |
| Match-details UI | Match metadata, schedule, teams, venue, score, and winner are displayed correctly. | **Passed** – prior local browser smoke test. |
| Temporary test account cleanup | Temporary browser account and its initial credit ledger entry are removed after testing. | **Passed** – cleanup completed. |

These were manual browser checks, not automated frontend component tests.

## 5. Public Deployment Verification

The application is deployed using the following services:

| Component | Platform |
|---|---|
| Frontend | Vercel |
| Backend API | Render |
| Database | TiDB Cloud |

### 5.1 Deployment URLs

**Frontend Application**

https://sports-prediction-app-lilac.vercel.app

**Admin Console**

https://sports-prediction-app-lilac.vercel.app/admin

**Backend Health Endpoint**

https://sports-prediction-api-rs86.onrender.com/api/health

**GitHub Repository**

https://github.com/NehaRajkumarPatil/sports-prediction-app

### 5.2 Public Verification Results

Public deployment checks were recorded on **December 14, 2026**.

| Test Case | Expected Result | Actual Result |
|---|---|---|
| Deployed frontend delivery | Request the Vercel application URL and receive the frontend page and built asset references. | **Passed** – frontend HTML and built asset references returned. Authenticated UI workflows were not tested in this check. |
| Deployed backend health | Request the Render `/api/health` endpoint. | **Passed** – returned `status: ok` and `databaseConfigured: true`. |
| Public sports API | Retrieve sports records from the deployed API. | **Passed** – application records returned. |
| Public teams API | Retrieve team records from the deployed API. | **Passed** – application records returned. |
| Public matches API | Retrieve match records from the deployed API. | **Passed** – application records returned. |
| Public completed-matches API | Retrieve completed match records from the deployed API. | **Passed** – application records returned. |

### 5.3 Deployment Verification Limitations

The public checks establish that the frontend was being served and that the backend health and public read endpoints were responding at the time of verification.

However:

- `databaseConfigured: true` indicates that database configuration is present. It does not independently confirm a successful live database query.
- Public API reads do not verify authenticated operations.
- No deployed prediction submission or virtual-credit deduction was performed as part of these checks.
- No deployed administrator credit adjustment or result settlement was performed as part of these checks.
- Successful local integration tests do not automatically establish successful integration against the deployed TiDB Cloud database.

Therefore, the deployment checks should not be interpreted as complete production end-to-end testing.

## 6. Recommended Manual and Not-Yet-Verified Tests

The following cases require additional verification.

| Test Case | Expected Result | Actual Result |
|---|---|---|
| Apply schema to an empty TiDB test database | All seven tables, expected keys, and constraints appear with their intended semantics. | **Not Tested** as part of the documentation update. |
| CHECK constraint enforcement in TiDB Cloud | Invalid values covered by schema checks are rejected by the database. | **Not Tested**. A previous read-only inspection found `tidb_enable_check_constraint` OFF for both session and global scope. Resolve and verify before relying on database CHECK constraints. |
| Full source-to-TiDB data copy | Row counts, IDs, foreign keys, balances, ledger entries, timestamps, and results match the consistent source snapshot. | **Not Tested**. |
| Concurrent predictions at the balance limit | No overspending, duplicate predictions, or partial ledger writes occur. | Existing integration coverage includes atomic debit and settlement; TiDB-specific stress and concurrency tests are **Not Tested**. |
| All CRUD endpoints on TiDB | API responses, validation, and constraint handling match the API contract. | Previous MySQL-compatible integration suite passed; a complete TiDB-specific endpoint suite is **Not Tested**. |
| Deployed authenticated and write workflows | HTTPS, API base URL, CORS, login, profile updates, prediction debit, credit adjustment, and result settlement work end to end. | **Not Tested** in the recorded public deployment review. |
| Direct production TiDB schema inspection | Confirm the deployed Render database target, table definitions, and CHECK constraint enforcement. | **Not Tested**; requires authorized read-only database access. A previous local-configured catalog query returned no visible table rows, but deployed public APIs returned persisted application records. Production must not be assumed empty. |
| Password reset, email verification, MFA, account deletion, and role management | These workflows should be available if included in a future release. | **Not Implemented / Not Applicable** to the current application. |

## 7. Running the Tests

### 7.1 Backend Tests

Open PowerShell and navigate to the backend directory:

```powershell
cd backend
```

Run the automated test suite:

```powershell
npm.cmd test -- --test-reporter=spec
```

The backend tests use Node.js's built-in test runner.

**Important:** Before running integration tests, confirm that the configured database is a dedicated disposable test database. Tests create and delete temporary records and must never be pointed at production.

### 7.2 Frontend Checks

Open another PowerShell terminal and navigate to the frontend directory:

```powershell
cd frontend
```

Run lint:

```powershell
npm.cmd run lint
```

Run the production build:

```powershell
npm.cmd run build
```

## 8. Test Environment and Safety

- Use a dedicated non-production database for integration tests.
- Do not run destructive schema or data scripts against production.
- Do not commit `.env` files, database passwords, JWT secrets, private keys, or certificates containing private material.
- Use controlled test accounts for prediction and settlement verification.
- Verify database backups before performing operational changes.
- Confirm the database target and permissions before running migrations or test scripts.
- Record the environment and date when reporting test results.

## 9. Overall Testing Status

| Area | Status |
|---|---|
| Backend automated tests | **Passed – 8 tests** in the last recorded run |
| Frontend lint | **Passed** in the previous verification |
| Frontend production build | **Passed** in the previous verification |
| Local browser smoke tests | **Passed** in the previous verification |
| Public frontend delivery | **Passed** on December 14, 2026 |
| Public backend health endpoint | **Passed** on December 14, 2026 |
| Public API read endpoints | **Passed** on December 14, 2026 |
| Complete deployed authenticated workflows | **Not Tested** |
| Deployed prediction and settlement workflows | **Not Tested** |
| Full TiDB-specific integration suite | **Not Tested** |
| Production schema and constraint verification | **Pending** |

## 10. Conclusion

The Matchday application has undergone backend automated testing, frontend linting and production-build checks, and local browser smoke testing. The last recorded backend suite completed with eight passing tests and no failures or skipped tests.

Public deployment checks also confirmed frontend delivery, backend health response, and successful public API reads on December 14, 2026.

Further verification is required for authenticated production workflows, prediction and settlement operations, and the deployed TiDB Cloud schema and constraint configuration.

The application remains a virtual-credit simulation. It does not support real-money wagering, deposits, withdrawals, payments, or redeemable rewards.