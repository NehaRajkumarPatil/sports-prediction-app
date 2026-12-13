# Testing

## Verification run

The following checks were run against the current workspace:

| Check | Command or workflow | Result |
| --- | --- | --- |
| Backend unit and MySQL integration tests | `cd backend; npm.cmd test -- --test-reporter=spec` | Passed: 8 tests, 0 failures, 0 skipped |
| Frontend lint | `cd frontend; npm.cmd run lint` | Passed |
| Frontend production build | `cd frontend; npm.cmd run build` | Passed; Vite transformed 2,305 modules |
| API health | `GET http://127.0.0.1:5000/api/health` | Passed; API returned `ok` and database configured |
| Registration and profile editing in browser | Register a temporary user, update profile name | Passed; updated name appeared in the profile and user sidebar |
| Completed results in browser | Open `/results` | Passed; six sample completed fixtures and scores rendered |
| Match details in browser | Open `/matches/49` | Passed; match metadata, score, and winner rendered from the API |
| Browser test cleanup | Delete the temporary account and its initial credit ledger row | Passed |
| Git secret/status check | Inspect outer repository status, tracked secret-like paths, and app ignore rules | No tracked credential/certificate files found; application directory is untracked and was not staged |

The backend suite covered admin dashboard and user administration, credit
adjustments, admin authorization, authentication/profile workflows, demo-admin
provisioning, sports/teams/matches, and prediction settlement. Its MySQL-backed
tests completed successfully using the configured local database and clean up
their temporary records.

The frontend package currently provides lint and production-build checks; it
does not define a separate automated component-test command. The new
profile/results/details flows were smoke-tested in the running Vite app against
the Express API.

The outer Git root is `C:\Users\np525`; it reports the application directory as
untracked. No application files were staged. The tracked-file scan found no
`.env`, private-key, or certificate files. The application `.gitignore`
excludes `.env` files and `backend/certs/`. Pre-existing changes elsewhere in
the outer repository were left untouched.

## Repeat the checks

Run backend tests from `backend`:

```powershell
npm.cmd test -- --test-reporter=spec
```

Run frontend checks from `frontend`:

```powershell
npm.cmd run lint
npm.cmd run build
```

Backend integration tests require the configured test database and TLS
settings. Use a dedicated non-production database: tests create uniquely named
temporary records and remove them when finished.
