# Requirement Analysis – Matchday

## 1. Purpose and Scope

Matchday is a web-based sports prediction simulation. Users select a participating team for an upcoming match and stake virtual credits. Administrators maintain sports, teams, schedules, results, and virtual-credit adjustments.

Credits are simulation-only, non-transferable, non-redeemable, and have no cash value.

### 1.1 In Scope

- User registration, login, JWT authentication, and limited profile editing.
- Public browsing of sports, teams, fixtures, and results.
- Authenticated prediction creation and private prediction history.
- Admin-only management of sports, teams, matches, results, and users (read/list).
- Admin prediction reports, dashboard statistics, and audited virtual-credit adjustments.
- Responsive web pages for implemented user and administrator workflows.
- REST APIs backed by a MySQL-compatible database.
- Cloud deployment of the frontend, backend API, and database.
- Deployment using Vercel, Render, and TiDB Cloud.

### 1.2 Out of Scope

- Real-money wagering, payments, deposits, withdrawals, prizes, or redemption.
- Sports data-provider feeds, live scores, odds, or automated result imports.
- Public administrator registration or self-service role elevation.
- Account deletion, role editing, email verification, password reset, and MFA endpoints, which are not present in the inspected API.
- Real-money payment integration and cash-value credit functionality.
- Automated production database migration and recovery workflows.

## 2. User Roles

| Role | Implemented Capabilities |
|---|---|
| User | Register and log in; read and edit own profile name and email; browse sports, teams, matches, and results; submit and view own predictions; use virtual credits through prediction stakes. |
| Admin | Access backend `/api/admin` operations, including dashboard statistics, paginated user listing, credit adjustments, sports/team/match management, prediction listing, and result settlement. |
| Guest | Register and log in; access public sports, team, and match read endpoints and the health check. Protected APIs reject unauthenticated requests. |

The backend authenticates JWTs and reads the current user role from the database for protected requests.

The browser also protects user and administrator pages based on role. However, server-side authorization remains authoritative.

## 3. Functional Requirements and Implementation Status

| Requirement | Status | Evidence / Qualification |
|---|---|---|
| User registration and login | Implemented | `/api/auth/register` and `/api/auth/login`; bcryptjs password hashing and JWT authentication. |
| Profile read and edit | Implemented | Users can read and update their own name and email. No password change endpoint. |
| Browse sports categories, teams, and fixtures | Implemented | Public paginated sports, teams, and matches APIs. |
| User dashboard and virtual balance | Implemented | `/dashboard`; balance reflects the API user response. |
| Submit prediction | Implemented | Open future match validation, participating-team validation, one prediction per user per match, and transactional credit debit. |
| Prediction history and detail | Implemented | Private prediction history and ownership-scoped detail endpoint. |
| Completed results and match details | Implemented | User-facing `/results` and `/matches/:id` pages. |
| Admin dashboard statistics and user list | Implemented | Dashboard statistics and paginated/filterable user listing. No user deletion or role-edit endpoint. |
| Admin sports and team CRUD | Implemented | Sports and team management; deletion is constrained by existing references. |
| Admin match scheduling and status | Implemented | Relationship validation and future schedule validation for create/update operations. |
| Result entry and settlement | Implemented | Single atomic settlement operation. Correct predictions receive the configured total payout multiplier; incorrect predictions receive no refund. |
| Admin prediction reports | Implemented | Paginated prediction listing with status, match, and user filters. |
| Admin virtual-credit adjustments | Implemented | Audited transactional ledger changes with a reason. Credits remain virtual. |
| Automated sports data and live scores | Planned | No external sports data-provider integration found. |
| Email verification, password reset, and MFA | Planned | No corresponding endpoints or screens found. |
| Cloud deployment | Deployed | Frontend hosted on Vercel, backend hosted on Render, and MySQL-compatible database hosted on TiDB Cloud. Public frontend delivery, backend health, and public API reads were checked on December 14, 2026. |
| Complete deployed workflow verification | Pending | Deployed authenticated operations, prediction submission, credit adjustments, and result settlement still require end-to-end verification. |

## 4. Non-Functional Requirements

### 4.1 Security

- Passwords are stored using secure hashing.
- Authentication uses signed, expiring JWTs.
- Protected routes use authentication and administrator authorization middleware.
- Request data is validated using Zod.
- Parameterized database queries are used to reduce SQL injection risk.
- Helmet is used for HTTP security headers.
- CORS is configured using allowed frontend origins.
- Database TLS verification is supported when the CA certificate is configured.
- Sensitive environment variables must not be committed to GitHub.

### 4.2 Data Integrity

- The database uses InnoDB-compatible DDL.
- Foreign keys and unique keys maintain relationships and prevent duplicate records.
- A credit transaction ledger maintains virtual-credit activity.
- Transactions and locking protect prediction debit and result settlement workflows.
- Prediction submission and settlement are designed to prevent partial credit updates.
- TiDB-specific schema and transaction behavior must be verified before relying on the deployed database for production operations.

### 4.3 Usability

- Responsive dark-themed user interface.
- Separate user and administrator experiences.
- Loading, error, and empty states.
- Reusable layout, form, and table components.
- Clear match information, prediction status, and virtual-credit balance.
- Accessible navigation between implemented application sections.

### 4.4 Maintainability

- Backend routes, controllers, validators, middleware, and services are separated.
- Frontend API service modules and protected routes are organized separately.
- Environment variables are used for deployment-specific configuration.
- Project setup, API, database, and deployment documentation are maintained.
- GitHub is used for source-code version control.

### 4.5 Portability

- The backend uses the MySQL protocol through `mysql2/promise`.
- The application uses TiDB Cloud as its MySQL-compatible database platform.
- Database schema, transaction behavior, constraints, and compatibility must be validated against the deployed TiDB environment.

### 4.6 Availability and Operations

- The frontend is deployed through Vercel.
- The backend API is deployed through Render.
- The database is hosted on TiDB Cloud.
- HTTPS and provider health endpoints are part of the deployment setup.
- Public frontend delivery and API read checks were recorded on December 14, 2026.
- Production database backup, restoration, monitoring, and rollback procedures still require verification.

## 5. Technology and Deployment Requirements

### 5.1 Technology Stack

| Component | Technology |
|---|---|
| Frontend | React.js, Vite, Tailwind CSS |
| Backend | Node.js, Express.js |
| Database | TiDB Cloud (MySQL-compatible) |
| Authentication | JWT, bcryptjs |
| API Communication | REST APIs, Axios |
| Database Connectivity | mysql2 |
| Frontend Hosting | Vercel |
| Backend Hosting | Render |
| Version Control | Git and GitHub |

### 5.2 Deployment Configuration

| Component | Deployment Platform | Status |
|---|---|---|
| Frontend application | Vercel | Deployed |
| Backend API | Render | Deployed |
| Database | TiDB Cloud | Configured for application use; deployed schema and full write-workflow verification pending. |
| Source code | GitHub | Repository available. |

### 5.3 Live Application Links

**User Application**

https://sports-prediction-app-lilac.vercel.app

**Admin Console**

https://sports-prediction-app-lilac.vercel.app/admin

**Backend Health Endpoint**

https://sports-prediction-api-rs86.onrender.com/api/health

**GitHub Repository**

https://github.com/NehaRajkumarPatil/sports-prediction-app

## 6. Deployment Verification

Public deployment checks were recorded on December 14, 2026.

| Verification | Result | Details |
|---|---|---|
| Frontend availability | Passed | Vercel returned the application HTML and built asset references. |
| Backend health endpoint | Passed | Render health endpoint returned `status: ok` and `databaseConfigured: true`. |
| Public sports API | Passed | Sports records were returned. |
| Public teams API | Passed | Team records were returned. |
| Public matches API | Passed | Match records were returned. |
| Public completed-matches API | Passed | Completed match records were returned. |

### Deployment Verification Limitations

- The backend health endpoint reports database configuration presence; it does not independently confirm a successful database query.
- Public API reads do not establish that authenticated operations are working.
- Deployed login, administrator operations, profile writes, prediction submission, credit adjustments, and result settlement were not verified in the recorded public checks.
- Local integration test results should not be treated as proof of complete deployed TiDB compatibility.

A previous inspection using a locally configured TiDB connection returned no visible table rows. However, deployed public APIs returned application records. This observation does not establish that the deployed production database is empty. The database target and metadata-permission difference still require investigation.

## 7. Constraints and Limitations

- The application uses virtual credits only.
- Credits cannot be exchanged for money or redeemed for rewards.
- No live sports data-provider integration is currently implemented.
- Password reset, email verification, MFA, account deletion, and role editing are not currently supported.
- The admin user-management functionality provides listing and virtual-credit adjustment, not account deletion or role changes.
- The backend test suite has previously passed against a MySQL-compatible test environment, but a complete TiDB-specific integration suite has not been verified.
- TiDB CHECK constraint enforcement requires further verification. A previous read-only inspection reported `tidb_enable_check_constraint` as OFF for both session and global scope.
- Production backup, restoration, monitoring, and rollback procedures require confirmation.

## 8. Future Enhancements

Potential future improvements include:

- Integration with verified sports data APIs.
- Real-time match score updates.
- Advanced prediction analytics and user statistics.
- Match reminders and notifications.
- Enhanced administrator reports.
- Additional automated frontend component and integration tests.
- Improved database compatibility and migration verification.
- Production monitoring, backup, and recovery procedures.
- Improved application performance and scalability.

## 9. Conclusion

Matchday is a full-stack sports prediction simulation that demonstrates modern frontend and backend development, REST API integration, database management, authentication, role-based authorization, and transactional virtual-credit workflows.

The application supports user registration, match browsing, prediction submission, prediction history, administrator management, result declaration, and virtual-credit settlement.

The frontend and backend are deployed through Vercel and Render, with TiDB Cloud providing MySQL-compatible database hosting.

Core application functionality has been covered by previously recorded backend automated tests, frontend quality checks, and local browser smoke tests. Public deployment checks have also confirmed frontend delivery, backend health response, and public API reads.

Further deployed end-to-end testing and database operational verification remain necessary before broader production use.

---

**Project:** Matchday – Sports Prediction Application  
**Developer:** Neha Rajkumar Patil  
**GitHub:** https://github.com/NehaRajkumarPatil/sports-prediction-app

**Predict. Compete. Celebrate.**