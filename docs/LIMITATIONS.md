# Limitations and Future Enhancements

Items below are separated from implemented behavior so that planned work is not
mistaken for a current feature.

## Current limitations

- No real-money, payment, deposit, withdrawal, cash prize, or redeemable-credit
  capability exists or is in scope.
- Fixtures/results are administratively maintained or illustrative seeded demo
  data; no live sports data feed is integrated.
- Authentication does not include email verification, password reset, MFA, or
  server-side token revocation.
- The user profile only supports name and email updates.
- Admin user management supports listing/search and audited virtual-credit
  adjustments; no account deletion or role-change endpoint exists.
- Dashboard stats are aggregate counts, not time-series analytics or charts.
- No confirmed live Vercel/Render URLs or deployment are available.
- The TiDB catalog was observed empty during read-only inspection; local MySQL
  catalog inspection did not complete because strict TLS handshake failed.
- TiDB `tidb_enable_check_constraint` was observed OFF for session and global
  scope. Resolve this before depending on database CHECK constraints.
- There is one historical SQL migration and no automatic migration runner or
  migration-history table. Operators must track applied versions explicitly.
- Frontend has lint/build checks but no dedicated component-test script.

## Realistic future enhancements

1. Establish a reviewed, versioned schema migration process and test it against
   the exact TiDB Cloud Starter tier.
2. Add frontend automated tests for auth, profile, result, match detail, admin
   forms, API errors, and mobile layouts.
3. Add provider-backed staging deployment, health/readiness checks, monitoring,
   alerting, backups, and tested restore/rollback procedures.
4. Add account recovery and email verification, then MFA for administrators.
5. Add configurable sports data ingestion with source attribution, update
   monitoring, and admin correction workflows.
6. Add report exports or time-window analytics if supported by an explicit
   product requirement.
7. Add audit retention and administrator activity review for role/credit/result
   operations.

Any commercial functionality would require separate legal/compliance review and
is explicitly outside the current virtual-credit simulation.

