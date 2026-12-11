# PulseCheck Frontend

Responsive React + TypeScript frontend for the PulseCheck uptime monitoring API.

## Requirements

- Node.js and npm
- The backend running at `http://localhost:5000`
- A configured MongoDB Atlas connection and backend environment (`server/.env`)

The API client currently uses the required base URL `http://localhost:5000/api/v1`. The backend's `CLIENT_URL` must match the browser origin, normally `http://localhost:5173`.

## Start the application

From the repository root, install client dependencies if needed and start Vite:

```sh
npm install --prefix client
npm run dev --prefix client
```

In another terminal, start the configured backend:

```sh
npm start --prefix server
```

Open the Vite URL printed in the terminal (normally `http://localhost:5173`). Register or sign in with a backend account to access the monitor dashboard.

## Client checks

```sh
npm run typecheck --prefix client
npm run lint --prefix client
npm run build --prefix client
```

The backend tests can be run separately:

```sh
npm test --prefix server
```

## Manual browser and Atlas verification

These are manual checks to perform against a running backend and MongoDB Atlas; they are not reported as automated verification:

1. Register an account, log in, reload the browser, and confirm the authenticated session remains. Cause a protected request to return HTTP 401 and confirm local auth is cleared and the browser navigates to `/login`.
2. Add a monitor using an externally reachable HTTP(S) URL. Confirm its name, URL, state, and public/private selection in the dashboard and the `monitors` collection.
3. Edit monitor fields and pause/resume it. Confirm the state changes in the dashboard and Atlas; after a minute interval, confirm paused monitors no longer receive new `monitorchecks` records.
4. Delete a monitor and confirm it disappears from the dashboard and the backend removes its monitor and check history.
5. Open monitor details after checks exist. Compare check timestamps, status codes, response times, and up/down states with the history table and response-time chart.
6. Enable the public status page and open its share link in a logged-out/private browser session. Confirm only opted-in monitors appear and no target URLs or private monitors are exposed; turn the public page off and confirm its public endpoint no longer serves it.
7. Check loading, empty, retry/error, invalid-input, and backend-unavailable states. Resize to mobile and desktop widths and confirm the forms, cards, chart, and navigation remain usable.
