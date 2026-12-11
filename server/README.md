# PulseCheck API

Express 5 and MongoDB/Mongoose backend for uptime checks. It provides JWT auth, owner-scoped monitor management, scheduled HTTP checks, historical check data, dashboard aggregates, and optional public status pages.

## Setup

Use Node.js and npm, then install the server dependencies with `npm install` from `server`. Copy `.env.example` to `.env` and set:

- `PORT`: API port (defaults to `5000`).
- `MONGODB_URI`: MongoDB Atlas connection URI for this environment.
- `JWT_SECRET`: private signing secret with at least 32 characters.
- `CLIENT_URL`: exact frontend origin permitted by CORS (Vite defaults to `http://localhost:5173`).

Run locally with `npm run dev --prefix server`, start with `npm start --prefix server`, and run tests with `npm test --prefix server`. Startup validates configuration, connects to MongoDB, and only then starts the HTTP server and one-minute monitor scheduler.

## API

All API paths are under `/api/v1`. JSON requests and responses are used unless a route returns `204`.

| Method | Path | Access | Purpose |
| --- | --- | --- | --- |
| `GET` | `/health` | Public | Service and MongoDB readiness |
| `POST` | `/auth/register` | Public | Create an account and return a JWT |
| `POST` | `/auth/login` | Public | Authenticate and return a JWT |
| `GET`, `POST` | `/monitors` | JWT | List owned monitors (page/limit) or create one |
| `GET`, `PATCH`, `DELETE` | `/monitors/:id` | JWT | Read, update/pause/resume, or delete an owned monitor |
| `GET` | `/monitors/:id/checks` | JWT | Paginated history; optional ISO `from`/`to` |
| `GET` | `/dashboard?rangeDays=30` | JWT | Monitor status, uptime, average latency, and latest check (1–90 days) |
| `GET`, `PATCH` | `/status-page/me` | JWT | Read or set public status-page enabled state |
| `GET` | `/public/status/:slug` | Public | Status page; only opted-in monitors, with no monitor URLs |

Send authenticated requests with `Authorization: Bearer <token>`. Monitor creation accepts `name`, HTTP(S) `url`, and optional `isPublic`; updates may set `name`, `url`, `isPublic`, or `state` (`active`/`paused`). Monitor list pagination defaults to 20 items; history defaults to 100 and permits up to 500.

## Check and statistics semantics

The scheduler selects active monitors every minute. Each request has a 10-second timeout, disables redirects, limits response body size, and records the HTTP status code, measured response time, and up/down result. HTTP 200–399 is up; other HTTP responses are down. Timeouts and network/URL failures are down with no HTTP status code. The monitor URL is resolved and checked against non-public address ranges before a request is made; requests use the validated resolved address to reduce DNS-rebinding risk.

Dashboard uptime is the percent of recorded checks marked up in the selected window; it is `null` when no checks exist. Average response time averages recorded response times in the same window and is also `null` without checks. Dashboard defaults to 30 days, up to 90 days. Public status pages use a fixed 30-day aggregate and reveal monitor names and status data only for monitors marked public. They do not expose account email or target URLs.

Check records currently have no automatic retention policy. Configure retention separately after deciding the required assessment/history period.


## Testing

### Automated Tests
- 20 automated tests passed.
- Tests executed using `npm test --prefix server`.

### Manual Testing
- MongoDB Atlas connection verified.
- Health endpoint verified.
- User registration and login verified.
- Monitor creation, listing and editing verified.
- Monitor pause and scheduler behavior verified.
- Monitor deletion verified.
- Unavailable website detection verified.
- Localhost URL rejection verified.
- Dashboard and check history verified.

## Bugs Found and Fixed

1. **Check history middleware:** The history validation middleware did not call `next()`, causing requests to hang. Fixed by calling `next()` after successful validation.

2. **URL validation:** Localhost URLs were initially accepted during monitor creation. Added public-host validation to monitor creation and URL updates.

3. **Unavailable website handling:** Verified that network failures are saved as DOWN checks without crashing the scheduler.