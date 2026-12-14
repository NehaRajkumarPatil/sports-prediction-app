# UI/UX Documentation

This describes the screens found in `frontend/src/pages/` and the connected
client routes. It records the current implementation rather than a proposed
design.

## Shared design and navigation

- Dark charcoal/navy surfaces with emerald accent styling, Tailwind CSS, Lucide
  icons, cards, bordered panels, and responsive grids.
- Separate user and admin layouts with side navigation, mobile menu controls,
  header/breadcrumb context, and loading/error handling in API-backed pages.
- User layout displays the authenticated user's name and virtual-credit balance
  and explicitly labels the balance as simulation-only.
- React Router guards user/admin areas. The backend separately enforces access.

## Authentication

### Registration — `/register`

Name, email, and password form. Password helper text communicates length and
hashing; the UI explains that credits are virtual and cannot be redeemed.
Successful registration receives the API-created session and navigates to the
user dashboard. Public admin role selection is not exposed.

### Login — `/login`

Email/password form with password visibility control, sign-in action, and link
to registration. The copy states entertainment-only/virtual-credit use. API
errors are surfaced through the shared Axios error helper.

## User screens

### Dashboard — `/dashboard`

- Welcome/date header and introductory sports message.
- Summary cards for available credits, upcoming fixtures, recent prediction
  count, and recent accuracy derived from currently loaded prediction data.
- Sport category filters and upcoming match cards with home/away teams, fixture
  schedule, and prediction-selection buttons.
- Prediction dialog collects a positive virtual-credit amount and submits to
  the prediction API.
- Recent prediction list and empty/error/loading states.
- Match cards link to match details.

### Completed results — `/results`

- Loads the paginated completed-match API.
- Shows sport, scheduled time, participants, final scores, winner/draw, and a
  link to the match detail view.
- Displays refresh, loading, error/retry, empty, and pagination states.

### Match details — `/matches/:id`

- Loads one match from the match details API.
- Shows sport/status, home and away teams, fixture date, venue, extra details,
  and final score/winner when the API result contains one.
- Returns to completed results for completed matches and to upcoming fixtures
  otherwise.

### Profile — `/profile`

- Loads the authenticated profile and permits updating display name and email.
- Displays the current account role and virtual balance read-only.
- On a successful update, updates AuthContext so the shared sidebar name stays
  synchronized.
- No password-change or avatar upload controls are implemented.

## Admin screens

Admin routes use the admin layout and require an authenticated admin role:

| Screen / route | Actual screen behavior |
| --- | --- |
| Dashboard `/admin` | Summary counts from admin stats API. |
| Users `/admin/users` | Search/filter/paginated user list; includes admin credit adjustment UI where implemented. No account delete or role-change action. |
| Sports `/admin/sports` | View, create, edit, and delete sports. |
| Teams `/admin/teams` | View, create, edit, and delete teams with sport selection. |
| Matches `/admin/matches` | View and create/edit fixtures; choose sport and teams; schedule and update status. |
| Results `/admin/results` | View completed matches and submit winning team and scores; settlement result is returned by backend. |
| Predictions `/admin/predictions` | View paginated predictions and filter by supported fields. |

There is no standalone credit-management page; adjustment is exposed within user
management. The API dashboard does not provide charts or time-series analytics;
the implemented statistics are counts. Exact deployed appearance and screenshots
require manual capture.

