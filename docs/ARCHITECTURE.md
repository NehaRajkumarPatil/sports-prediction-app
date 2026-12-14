# System Architecture

## Component diagram

```mermaid
flowchart LR
  User[User or admin browser]
  subgraph Vercel["Vercel target (not deployed/verified)"]
    SPA[React SPA built by Vite]
    UI[React Router pages and layouts]
    Axios[Axios API services]
  end
  subgraph Render["Render target (not deployed/verified)"]
    Express[Express application]
    Routes[API routers]
    Auth[JWT authentication and admin authorization]
    Validate[Zod request validation]
    Controllers[Controllers]
    Services[Business services and transactions]
    Pool[mysql2/promise pool with TLS CA]
  end
  TiDB[(TiDB Cloud MySQL-compatible cluster)]
  User --> SPA
  SPA --> UI --> Axios
  Axios -->|HTTPS JSON + Bearer token| Express
  Express --> Routes
  Routes --> Auth
  Routes --> Validate
  Auth --> Controllers
  Validate --> Controllers --> Services --> Pool
  Pool -->|TLS| TiDB
```

## Frontend

Vite builds the React single-page app from `frontend/src`. React Router maps
guest, user, and admin pages; `RequireAuth` checks authentication state and role.
`AuthContext` holds the current user, session readiness, sign-in/sign-up and
profile update functions. The API client uses Axios, sends a bearer token from
browser `sessionStorage`, and uses `VITE_API_BASE_URL` (defaults to `/api`).
During development, Vite proxies `/api` to `VITE_DEV_API_PROXY_TARGET` (default
`http://localhost:5000`).

The frontend is a presentation layer and its route guard is not an authorization
boundary. API role checks are mandatory.

## Backend

Express app middleware includes Helmet, configured CORS, JSON body parsing (10
KB limit), route routers, 404 handling, and centralized error responses. Routes
connect validators, middleware, and controllers. Controllers shape HTTP status
and response envelopes; services contain SQL and transaction logic.

Admin routes are mounted behind JWT authentication and `authorizeAdmin`.
Authenticated user routes read `users.role` from the database after JWT
verification. Registration/login use bcryptjs and HS256 JWTs. Database access
uses the `mysql2/promise` pool and parameterized SQL.

## Data and transactional behavior

The relational model comprises users, sports, teams, matches, predictions,
credit transactions, and results. The schema and Mermaid ERD are documented in
[Database Architecture](./DATABASE.md).

Prediction submission locks the match and user-balance rows, validates match
state/participant/stake, and commits prediction, debit, and ledger entry as one
transaction. Settlement locks the match and pending predictions, writes a
single result, updates outcomes, issues eligible virtual payouts, writes ledger
entries, and marks the match complete atomically.

## Authentication and API communication

1. Login/register sends JSON over the configured API origin.
2. Backend hashes passwords for registration and returns safe user fields plus
   an access token.
3. Frontend stores the token for the current browser session and sends
   `Authorization: Bearer ...`.
4. Backend verifies HS256 token, reloads the account role, and checks admin
   authorization for `/api/admin`.
5. Backend services issue parameterized SQL through the pool; when configured,
   TLS uses a trusted CA with certificate verification.

JWT revocation/logout is client-side token removal; no server-side token
blacklist is implemented.

