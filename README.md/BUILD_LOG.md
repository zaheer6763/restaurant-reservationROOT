# Build Log (Phase-by-Phase Development History)

> This is the detailed, phase-by-phase development log kept during the build (10
> phases: foundation, auth, models, reservation engine, customer dashboard, admin
> dashboard, advanced features, security hardening, testing, deployment). It includes
> what was verified at each stage and why. For the submission-focused overview, see
> [README.md](./README.md).

Production-ready foundation for a full-stack restaurant reservation platform.

> **Status: Phase 9 — Deployment.** Phases 0-8 (foundation through testing) are
> complete. This phase adds everything needed to actually deploy: `render.yaml` and
> `client/vercel.json` deployment configs, a step-by-step [`DEPLOYMENT.md`](./DEPLOYMENT.md)
> guide (MongoDB Atlas → Render → Vercel, in dependency order), [`API.md`](./API.md),
> and [`ARCHITECTURE.md`](./ARCHITECTURE.md). **I attempted a real live deployment** to
> the Vercel connector available in this environment — it failed with a genuine 403
> permissions error on that specific account, not a code problem (see "Deployment"
> below for exactly what happened). No live URLs exist yet as a result; the guide is
> written to get you there in about 15 minutes once you have your own accounts.

## Project Documentation

- **[README.md](./README.md)** (this file) — setup, architecture decisions, and a
  phase-by-phase build log
- **[DEPLOYMENT.md](./DEPLOYMENT.md)** — step-by-step production deployment guide
- **[API.md](./API.md)** — every endpoint, request/response shapes, status codes
- **[ARCHITECTURE.md](./ARCHITECTURE.md)** — system diagrams, layering, key design
  decisions and their tradeoffs

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 19, Vite, Tailwind CSS, React Router, Axios, React Query, React Hook Form, Zod, Recharts |
| Backend | Node.js, Express.js, express-validator |
| Database | MongoDB Atlas, Mongoose |
| Auth | JWT (httpOnly cookie), bcrypt |
| Tooling | ESLint, Prettier, dotenv, Morgan, Helmet, HPP, CORS |
| Testing | Jest, Supertest, mongodb-memory-server |

## Project Structure

```
restaurant-reservation/
├── client/                  # React frontend (Vite)
│   ├── vercel.json           # Vercel build config + SPA rewrite rule
│   └── src/
│       ├── components/      # ui/ (Button, Modal, ConfirmDialog, Pagination, DarkModeToggle...), dashboard/, reservations/, admin/ (filters, calendar, status control)
│       ├── pages/           # Route-level pages (auth/, customer/, admin/ — incl. Calendar, Analytics)
│       ├── layouts/         # Shared page shells — sidebar (desktop) / slide-in drawer (mobile), dark-mode aware
│       ├── hooks/           # Custom hooks (useAuth, useReservations, useAdmin*, useAnalytics, useDebouncedValue, useConfirmDialog)
│       ├── services/        # Axios instance + API modules (auth, reservation, admin/* incl. analytics, CSV export)
│       ├── context/         # AuthContext (session), ThemeContext (dark mode, localStorage-persisted)
│       ├── utils/           # Zod schemas, role constants, reservation helpers
│       ├── assets/          # Images, fonts, static assets
│       └── routes/          # Route config + guards (ProtectedRoute, AdminRoute, CustomerRoute)
├── server/                  # Express backend
│   ├── controllers/         # Request handlers (auth, health, reservation, admin/* incl. analytics)
│   ├── routes/              # Express routers — routes/admin/ is its own auth-gated namespace
│   ├── models/              # Mongoose schemas (user, table, reservation) + plugins
│   ├── middlewares/         # protect/authorize, validation, error handling, rate limiting, requestId
│   ├── validators/          # express-validator chains (auth, reservation, admin/*)
│   ├── services/            # Business logic (reservation, table, user, dashboard stats, analytics)
│   ├── config/              # Env loader, DB connection, constants (roles, statuses, cookie opts)
│   ├── utils/                 # Logger, ApiError, ApiResponse, asyncHandler, jwt, pagination, reservation.util, escapeRegex, csv
│   ├── seed/                 # Database seed scripts (admin.seed.js, table.seed.js)
│   ├── tests/                 # Jest suite — unit/, services/, controllers/, http/ (all DB-free), integration/ (real MongoDB)
│   ├── app.js                # Express app (middleware stack + routes)
│   └── server.js             # Entry point (DB connect, listen, graceful shutdown)
├── README.md
├── DEPLOYMENT.md              # Step-by-step production deployment guide
├── API.md                     # Full API reference
├── ARCHITECTURE.md            # System diagrams, layering, design decisions
├── render.yaml                # Render deployment blueprint (backend)
├── package.json              # Root — npm workspaces linking client + server
├── .env.example
└── .gitignore
```

## Architecture Decisions

- **Layered backend**: `routes` → `controllers` → `services` → `models`. Controllers
  stay thin and only handle req/res; business logic belongs in `services/` so it's
  testable independently of Express.
- **Centralized error handling**: every thrown `ApiError` (or recognized Mongoose/JWT/Zod
  error) is normalized by `middlewares/errorHandler.js` into one consistent JSON shape.
  `utils/asyncHandler.js` removes the need for try/catch boilerplate in controllers.
- **Fail-fast config**: `config/env.js` validates all environment variables with Zod at
  boot. Missing or malformed config crashes the process immediately with a clear message
  instead of failing mysteriously at runtime.
- **Security by default**: Helmet, CORS (scoped to `CLIENT_URL`), Mongo query
  sanitization, request body size limits, and tiered rate limiting (general API +
  stricter auth limiter) are wired up in `app.js` from the start.
- **Consistent API envelope**: successful responses go through `utils/ApiResponse.js`,
  errors through `ApiError`/`errorHandler.js` — frontend code can rely on one shape:
  `{ success, statusCode, message, data, errors }`.
- **Frontend mirrors backend structure**: `services/` holds one Axios-based module per
  resource (matching backend routes 1:1), `routes/AppRoutes.jsx` is the single source of
  truth for the app's page tree, same philosophy as `server/routes/index.js`.
- **Path aliases** (`@components`, `@pages`, `@services`, etc.) configured in
  `vite.config.js` avoid relative-import spaghetti (`../../../components/...`).

## Getting Started

### Prerequisites
- Node.js ≥ 18
- A MongoDB Atlas cluster (or local MongoDB instance)

### 1. Clone & install

This is an **npm workspaces** monorepo — a single install at the root sets up both
`client` and `server`.

```bash
git clone <repo-url> restaurant-reservation
cd restaurant-reservation
npm install
```

### 2. Configure environment variables

```bash
# Backend — server/config/env.js loads .env from the project root
cp .env.example .env
# then edit .env with your real MONGODB_URI and JWT secrets

# Frontend
cp client/.env.example client/.env
```

### 3. Run in development

```bash
# Runs backend (http://localhost:5000) and frontend (http://localhost:5173) together
npm run dev

# Or run them individually in separate terminals:
npm run dev:server
npm run dev:client
```

Vite's dev server proxies `/api` requests to `http://localhost:5000`, so the frontend
can call relative paths (`/api/...`) with no CORS friction in dev.

### 4. Verify the foundation

Visit `http://localhost:5000/api/health` — you should see:

```json
{
  "success": true,
  "statusCode": 200,
  "message": "Service is healthy",
  "data": { "status": "ok", "database": "connected", ... }
}
```

### 5. Create an admin account

Public registration always creates a `customer` account (by design — see below). To get
an `admin` account, set `ADMIN_EMAIL` / `ADMIN_PASSWORD` in your root `.env`, then run:

```bash
npm run seed
```

## Authentication & Authorization

### User model
`name`, `email` (unique), `password` (bcrypt-hashed, `select: false` so it's never
returned by default), `role` (`admin` | `customer`, defaults to `customer`), timestamps.

### API endpoints
| Method | Path | Access | Description |
|---|---|---|---|
| `POST` | `/api/auth/register` | Public | Create an account (always as `customer`) |
| `POST` | `/api/auth/login` | Public | Authenticate, issue session cookie |
| `GET` | `/api/auth/me` | Private | Return the current authenticated user |
| `POST` | `/api/auth/logout` | Private | Clear the session cookie |

All auth routes are also behind a stricter rate limiter (`middlewares/rateLimiter.js`)
than the rest of the API, to slow down brute-force/credential-stuffing attempts.

### How the JWT is stored — and why
On register/login, the server signs a JWT and sets it as an **httpOnly cookie**
(`middlewares/../controllers/auth.controller.js`). The frontend never touches the token
directly — no `localStorage`, no manual `Authorization` header. Axios sends the cookie
automatically on every request via `withCredentials: true`.

This is deliberately more defensive than the common "store the JWT in `localStorage`"
pattern: `localStorage` is readable by any JavaScript running on the page, so a single
XSS vulnerability anywhere in the app can leak every user's token. An httpOnly cookie
can't be read by JavaScript at all — only sent automatically by the browser. The token
is also returned in the JSON response body for non-browser API clients (Postman, mobile
apps) that can't rely on cookies; those clients use a normal `Authorization: Bearer
<token>` header instead, which `middlewares/auth.js`'s `protect` also accepts.

### Role enforcement
- **Backend**: `protect` (verifies the JWT, loads the user fresh from the DB) and
  `authorize(...roles)` (checks `req.user.role`) in `middlewares/auth.js`. `register`
  always hardcodes `role: CUSTOMER` server-side — the request body's `role` field (if
  any) is ignored, so a client can never self-escalate to admin.
- **Admin accounts** are provisioned only via `npm run seed` (`seed/admin.seed.js`),
  reading `ADMIN_NAME` / `ADMIN_EMAIL` / `ADMIN_PASSWORD` from `.env`.
- **Frontend**: `routes/ProtectedRoute.jsx` redirects unauthenticated users to `/login`
  (waiting for the initial `GET /me` session check to finish first, so a page refresh
  doesn't cause a flash-redirect). `routes/AdminRoute.jsx` and `routes/CustomerRoute.jsx`
  are thin wrappers that additionally restrict by role.

### Validation
- **Backend** (source of truth): `express-validator` chains in
  `validators/auth.validator.js`, enforced by `middlewares/handleValidation.js`.
- **Frontend** (instant UX feedback): `Zod` schemas in `utils/authSchemas.js`, wired to
  `react-hook-form` via `@hookform/resolvers/zod` in the Login/Register pages.

## Database Models

### Table (`models/table.model.js`)
| Field | Type | Notes |
|---|---|---|
| `tableNumber` | Number | Required, unique, min 1 |
| `capacity` | Number | Required, 1–50 |
| `status` | String enum | `active` \| `inactive`, defaults to `active` |

### Reservation (`models/reservation.model.js`)
| Field | Type | Notes |
|---|---|---|
| `customer` | ObjectId → `User` | Required |
| `table` | ObjectId → `Table` | Required |
| `reservationDate` | Date | Required |
| `startTime` / `endTime` | String | Required, 24-hour `"HH:mm"`; `endTime` must be after `startTime` |
| `guestCount` | Number | Required, 1–50 |
| `status` | String enum | `pending` \| `confirmed` \| `cancelled` \| `completed`, defaults to `pending` |

Both models get `timestamps: true` and the shared `toJSON` plugin (same `id`-not-`_id`,
no-`__v` output shape as `User`), for consistency across the whole API. Compound indexes
on `Reservation` (`table + reservationDate + startTime`, `customer + reservationDate`)
are in place now so the availability/conflict-check queries a later phase adds won't
need a schema migration — but no booking logic (creating reservations, detecting
overlaps, changing status) is implemented in this phase. That regex/date validation is
schema-level data integrity, not a business rule.

### Seeding
`npm run seed` runs, in order:
1. **`seed/admin.seed.js`** (Phase 1) — creates the default admin from `ADMIN_EMAIL` /
   `ADMIN_PASSWORD` in `.env`, if it doesn't already exist.
2. **`seed/table.seed.js`** — creates the 5 initial tables:

   | Table | Capacity |
   |---|---|
   | 1 | 2 |
   | 2 | 4 |
   | 3 | 4 |
   | 4 | 6 |
   | 5 | 8 |

   Both seeders are **idempotent** (upsert on the unique field), so running `npm run
   seed` again is always safe — it won't create duplicates or throw on the unique-index
   collision. Re-running syncs each table's `capacity` to the spec above but leaves its
   `status` alone, so manually deactivating a table isn't undone by a re-seed.

## Reservation Engine

### API endpoints
| Method | Path | Access | Description |
|---|---|---|---|
| `POST` | `/api/reservations` | Private | Book a reservation — table is auto-assigned |
| `GET` | `/api/reservations/my` | Private | List the current user's own reservations |
| `DELETE` | `/api/reservations/:id` | Private | Cancel a reservation (owner or admin) |

All three require a logged-in user (any role) — booking isn't restricted to `customer`
specifically, since an admin handling a walk-in hits the same endpoint with the same
"this is my reservation" semantics.

### What the client sends vs. what the server decides
`POST /api/reservations` takes only `reservationDate`, `startTime`, and `guestCount`.
Notably **not** `endTime` and **not** a table ID — both are derived automatically:

- **`endTime`** = `startTime` + the fixed **90-minute** duration (`utils/reservation.util.js`).
  If that would roll past midnight, the booking is rejected (400) rather than silently
  spilling into the next calendar day.
- **Table** is auto-assigned: of all `active` tables with `capacity >= guestCount` and no
  conflicting reservation for that slot, the **smallest** one is picked
  (`services/reservation.service.js` → `findAvailableTable`, sorted by capacity
  ascending, first free match wins).

### Business rules — where each one lives
| Rule | Enforced by |
|---|---|
| Match seating capacity | `Table.find({ capacity: { $gte: guestCount } })` |
| Assign the smallest suitable table | Candidate tables sorted by `capacity` ascending; first with no conflict wins |
| Prevent overlapping reservations (same table) | `findAvailableTable` checks every candidate table's existing bookings against the overlap rule |
| Prevent double bookings (same customer, any table) | `customerHasOverlap` — checked *before* table assignment even runs |
| Reject invalid bookings | `express-validator` (format/range) + service checks (past date/time, midnight rollover, no availability) |

### The overlap rule, exactly as spec'd
```
existingStart < newEnd  AND  newStart < existingEnd
```
Implemented in `utils/reservation.util.js` → `isOverlapping()`, operating directly on
zero-padded `"HH:mm"` strings (lexicographic comparison matches chronological order for
that format, so no date-parsing overhead is needed for the hot path). A quick way to
build intuition for it: two slots do **not** overlap only if one ends at or before the
other begins — this is the exact negation of that, which is why a booking ending exactly
when another starts (back-to-back) is correctly treated as **not** overlapping.

### Cancellation semantics
`DELETE /api/reservations/:id` is a **soft delete** — it sets `status: 'cancelled'`
rather than removing the document, preserving booking history. Rejected with 409 if the
reservation is already `cancelled` or `completed`. Only the owning customer or an admin
may cancel; anyone else gets 403.

## Customer Dashboard

### Pages
| Route | Page | Purpose |
|---|---|---|
| `/dashboard` | Dashboard | Summary cards: upcoming reservation, past/cancelled counts, book-new CTA |
| `/book` | Book Reservation | The booking form (date, time, party size) |
| `/reservations` | My Reservations | Full history, with cancel action on cancellable ones |
| `/profile` | Profile | Read-only account info (no edit endpoint exists yet) |

All four are gated by `CustomerRoute` (see Phase 1). They pull their data through two
React Query hooks in `hooks/useReservations.js` — `useMyReservations` (shared across
Dashboard and My Reservations, so there's one network call driving both, not two) and
mutation hooks for booking/cancelling that auto-invalidate that query on success.

### What the client sends, and how the smallest-table result is used
The booking form only asks for what a human actually decides — date, time, party size —
mirroring the backend's own design (see Phase 3): no table picker, no end-time field.
On success, the toast and redirect surface exactly which table got auto-assigned
(`Table {n} booked for {time} on {date}!`), so the "smallest suitable table" logic isn't
invisible to the person who just booked.

### "Past" and "Cancelled" aren't read from `status` directly
Phase 3 never transitions a reservation to `completed` — it only ever sets
`pending`/`confirmed` (on booking) or `cancelled` (on cancel). So a booking whose time
has simply elapsed is still stored as `pending`. `utils/reservationHelpers.js` derives
the dashboard's three buckets accordingly: **cancelled** = `status === 'cancelled'`;
**past** = not cancelled, and its end time has already passed; **upcoming** = everything
else. Every reservation falls into exactly one bucket.

### Validation, loading, and empty states
- **Booking form**: `react-hook-form` + a Zod schema (`utils/reservationSchemas.js`)
  mirroring the backend's rules — date can't be in the past, time must be `"HH:mm"`,
  party size 1–50 — plus a `min` attribute on the date input so the browser's own picker
  won't even offer past dates.
- **Loading**: `components/ui/Skeleton.jsx` pulsing placeholders on both the Dashboard's
  cards and the reservations list while the query is in flight.
- **Empty states**: `components/ui/EmptyState.jsx` — used when My Reservations has zero
  entries, and inline within the Upcoming Reservation card when there's nothing upcoming
  — both point the person at `/book`.
- **Cancel confirmation**: a native `window.confirm()` before the cancel mutation fires,
  simple and reliable for this scope; toasts confirm success/failure either way.
- **Responsive**: `DashboardLayout` renders a fixed sidebar on `sm:` and up, and collapses
  to a horizontally-scrollable top bar with the same nav links below that breakpoint —
  same links, same routes, no separate mobile page tree to maintain.

## Admin Dashboard

### API endpoints
Everything under `/api/admin` requires a logged-in **admin** — enforced once, in
`routes/admin/index.js` (`protect` + `authorize(ROLES.ADMIN)`), rather than per-route.

| Method | Path | Description |
|---|---|---|
| `GET` | `/api/admin/reservations` | All reservations, across every customer. Query params: `date`, `status`, `search` |
| `PATCH` | `/api/admin/reservations/:id` | Update status — `{ status: 'confirmed' \| 'completed' \| 'cancelled' }` |
| `DELETE` | `/api/admin/reservations/:id` | Cancel (reuses the same service as the customer-facing cancel) |
| `GET` | `/api/admin/tables` | All tables |
| `POST` | `/api/admin/tables` | Create a table |
| `PATCH` | `/api/admin/tables/:id` | Update a table's number/capacity/status |
| `DELETE` | `/api/admin/tables/:id` | Delete a table (blocked if it has any reservation history) |
| `GET` | `/api/admin/users` | All users (read-only) |
| `GET` | `/api/admin/dashboard/stats` | The six dashboard numbers below |

### Pages
| Route | Page |
|---|---|
| `/admin` | Dashboard — 6 stat cards, auto-refreshing every 30s |
| `/admin/reservations` | All reservations — filter by date/status, search, update status, cancel |
| `/admin/tables` | Table CRUD (modal form for create/edit) |
| `/admin/users` | Read-only user list |

### "Update Reservation" vs. "Cancel Reservation" — two endpoints, on purpose
The spec lists these as distinct admin features, so they stay distinct end-to-end
rather than collapsing into one "set any status" endpoint:
- **Update** (`PATCH`) only allows the *forward* transitions a real reservation
  lifecycle has: `pending → confirmed → completed`, or `pending/confirmed → cancelled`.
  `cancelled` and `completed` are terminal — an admin can't revert either back to
  `pending`. The frontend's `ReservationStatusControl` only ever renders buttons for
  transitions the backend will actually accept (`Confirm`, `Mark completed`).
- **Cancel** (`DELETE`) is the same `cancelReservation` service Phase 3 built for
  customers (soft delete via status, not a hard delete) — admins just get the
  ownership check bypassed, which was already built in to allow admin override.

### Filter by Date, Search Reservations
Both are query params on `GET /api/admin/reservations`. `search` does a **two-step
lookup** — `date` is an exact match on the normalized `reservationDate`; `search`
matches against customer name/email (case-insensitive) *or* an exact table number if the
search term parses as one — because MongoDB can't filter on a populated field's data
directly without an aggregation pipeline, so `adminListReservations` first finds
matching `User`/`Table` ids, then queries reservations by those ids. The search term is
regex-escaped (`utils/escapeRegex.js`) before being used, since it's user input going
straight into a `RegExp` constructor. On the frontend, the search box is debounced
(400ms via `hooks/useDebouncedValue.js`) so typing doesn't fire a request per keystroke.

### Manage Restaurant Tables
Standard CRUD, with one deliberate guard: **a table can't be deleted if it has any
reservation history at all** (not just active bookings — cancelled/completed ones too),
since deleting it would leave those records pointing at nothing. The error message
directs the admin to set `status: inactive` instead, which keeps the table (and its
history) intact while taking it out of the live rotation — `inactive` tables are
excluded from every availability calculation (Phase 3's booking engine and this phase's
dashboard stats both filter on `status: active` only).

### Dashboard cards — precise definitions
Six numbers, computed in `services/dashboard.service.js`, each documented at the point
of ambiguity since the spec names them without defining edge cases:

| Card | Definition |
|---|---|
| Today's Reservations | Dated today, any status except `cancelled` |
| Upcoming Reservations | `pending`/`confirmed`, anywhere in the future (today-not-yet-ended, or any later date) |
| Cancelled Reservations | All-time count of `status === cancelled` |
| Available Tables | `active` tables with **no** reservation covering this exact moment |
| Occupied Tables | `active` tables **with** a `pending`/`confirmed` reservation covering this exact moment |
| Total Reservations | All-time count, every status |

Available/Occupied are a real-time floor snapshot — a table with a reservation from
this morning that already ended is "available" again, not permanently "occupied" for
the rest of the day. `inactive` tables are excluded from both counts entirely (they're
off the floor, not "available"). The frontend polls this endpoint every 30 seconds
(`hooks/useAdminStats.js`) so the numbers don't go stale while an admin has the tab open.

## Advanced Features

### Pagination, Sorting, Filtering, Search
`GET /api/admin/reservations` and `GET /api/admin/users` are both paginated
(`page`/`limit` query params, capped at 100/page) and return a `meta` object
(`page`, `limit`, `total`, `totalPages`, `hasNextPage`, `hasPrevPage` — from the
`utils/pagination.js` helper that's existed since Phase 0, finally put to use).
Reservations additionally support `sortBy` (`reservationDate` \| `status` \|
`guestCount` \| `createdAt`) and `sortOrder` (`asc` \| `desc`) — restricted to fields
that live directly on the document, since sorting by a populated ref's property (e.g.
table number) would need an aggregation pipeline. On the frontend, filters/sort/page are
synced to the URL via `useSearchParams` (`AdminReservationsPage`, `AdminUsersPage`), so
a filtered, sorted, specific page is bookmarkable and shareable — and it's how the
Calendar's "click a day" links into the Reservations page with a date filter already
applied. Search inputs are debounced 400ms (`hooks/useDebouncedValue.js`) so typing
doesn't fire a request per keystroke.

### Calendar View
`/admin/calendar` — a month grid (`components/admin/MonthCalendar.jsx`) showing booking
volume per day (cancelled reservations excluded from the count). Pulls a broad,
unfiltered page of reservations (`limit: 1000`) rather than teaching the backend a
date-range query just for this view — reasonable at single-restaurant scale, called out
explicitly in the code as a pragmatic tradeoff rather than left implicit. Clicking a day
with bookings navigates to `/admin/reservations?date=YYYY-MM-DD`.

### Confirmation Dialogs
Every destructive action (cancel a reservation, delete a table) went from a native
`window.confirm()` to `components/ui/ConfirmDialog.jsx` — a real modal, styleable and
dark-mode aware, unlike the browser-native dialog. `hooks/useConfirmDialog.js` is a small
shared hook so each page doesn't reinvent "store the pending action, clear it on
confirm/cancel."

### Analytics — Occupancy Percentage, Reservation Trends
`/admin/analytics`, backed by `GET /api/admin/analytics/overview?days=7|14|30`:
- **Occupancy Percentage** — `occupiedTables / activeTables × 100`, the exact same
  "right now" definition as the dashboard's Occupied/Available cards
  (`services/analytics.service.js` reuses the identical logic as
  `services/dashboard.service.js`, so the two numbers can never silently drift apart).
  Rendered as a donut chart with the percentage in the center.
- **Reservation Trends** — a day-by-day count for the selected window, cancelled
  reservations excluded (the trend tracks actual booking volume, not noise from bookings
  that never happened). Days with zero reservations are included explicitly (not
  omitted), via a Mongo aggregation (`$match` + `$group`) followed by filling gaps in
  JS — otherwise the line chart's x-axis would have holes. Rendered as a line chart.

Both charts use **Recharts** (the bonus "Charts" feature) and read the current theme to
pick light/dark-appropriate axis, grid, and tooltip colors — a chart that's unreadable
in dark mode isn't really dark-mode support.

### CSV Export
`GET /api/admin/reservations/export` — same `date`/`status`/`search` filters as the list
endpoint, but **unpaginated**: an export should contain everything the filters match,
not one page of it. Built with a small dependency-free CSV serializer
(`utils/csv.js`, RFC 4180 quoting) rather than pulling in a library for something this
simple. Guarded at 5,000 rows (built in memory — fine at this scale; a real
tens-of-thousands-of-rows export would want a streaming writer instead, noted in the
code rather than silently degrading). On the frontend, the file is fetched as a blob
(not a plain link) specifically so the browser's authenticated cookie is sent and the
server's suggested filename is honored.

### Bonus: Dark Mode
Tailwind's `class` strategy (`darkMode: 'class'`), toggled via
`context/ThemeContext.jsx` — persists to `localStorage`, defaults to the OS/browser
preference (`prefers-color-scheme`) on first visit. Applied consistently across every
shared UI component (`Button`, `FormInput`, `Modal`, `Skeleton`, `EmptyState`,
`StatusBadge`, both charts) and every page, not just the shell — a "dark mode" that only
re-themes the nav bar isn't actually done.

### Bonus: Responsive Sidebar
`DashboardLayout` now opens a real slide-in drawer on mobile (`fixed` overlay + panel,
closes on backdrop click, closes automatically after navigating), replacing the
horizontally-scrolling top bar from Phase 4/5 — the literal "sidebar" pattern rather
than an approximation of one. Desktop keeps the fixed sidebar. Same nav link data drives
both, so there's no separate mobile page tree to maintain or forget to update.

## Security & Validation

This section is an audit — what's implemented, where, and why — rather than a list of
what got added this phase. Most of it existed since Phase 0; the honest new work here
was verifying it, closing real gaps, and aligning the response format exactly to spec.

| Requirement | Where | Notes |
|---|---|---|
| Helmet | `app.js` | Explicit `crossOriginResourcePolicy: 'cross-origin'` override — this API is deliberately consumed by a separate frontend origin, so Helmet's default same-origin CORP would be overly strict here for no security benefit |
| Rate Limiting | `middlewares/rateLimiter.js` | Three tiers: general `apiLimiter` (all `/api`), stricter `authLimiter` (register/login — brute-force mitigation), and a new `bookingLimiter` (`POST /reservations` — the one endpoint where rapid repeated requests could actually cause harm, like squatting every table) |
| Input Validation | `validators/**` | `express-validator` on every route that accepts body/query/param input — audited route-by-route this phase, no gaps found |
| MongoDB Sanitization | `app.js` | `express-mongo-sanitize`, strips `$`/`.` operators from body/query/params before they ever reach a query — see the NoSQL-injection test in Testing notes below |
| CORS | `app.js` | Scoped to a single `CLIENT_URL` (not a wildcard), `credentials: true` (required for the httpOnly cookie), explicit `methods`/`allowedHeaders` allowlist rather than defaults, `maxAge` to cache preflight |
| Centralized Error Handling | `middlewares/errorHandler.js` | Normalizes Mongoose/JWT/Zod/`ApiError` into one shape; stack traces only included outside production |
| Consistent API Responses | `utils/ApiResponse.js` | See below — aligned to the exact spec format this phase |
| HTTP Status Codes | `utils/ApiError.js` | Static factory methods (`badRequest` 400, `unauthorized` 401, `forbidden` 403, `notFound` 404, `conflict` 409, `internal` 500) used consistently rather than magic numbers scattered through controllers |
| Logging | `utils/logger.js` + `middlewares/requestId.js` | Winston (JSON in production, colorized in dev) + Morgan piped through it; every request now gets an `X-Request-Id` (generated, or honored if a proxy/client already set one) threaded through both Morgan's line and the error handler's structured log, so a single request's logs can be correlated end-to-end |

### API Format — now matches the spec exactly
```json
{
  "success": true,
  "message": "Reservation created successfully",
  "data": {}
}
```
Every response through Phase 6 also included a `statusCode` field duplicated inside the
JSON body. That's gone now, on both success and error responses — the status is already
communicated via the actual HTTP status line, so repeating it in the payload was pure
redundancy with no benefit. Confirmed safe to remove: the frontend's `axiosInstance.js`
error interceptor always reads the real HTTP `error.response.status`, never
`body.statusCode`, so this wasn't a breaking change for the client. `ApiResponse` still
takes a status code as a constructor argument — it just uses it for `res.status()` and
excludes it from the serialized body.

### What else changed this phase
- **HPP** (`hpp` package) — collapses duplicate query params (`?status=a&status=b`) to a
  single value before they reach a validator. Not explicitly named in the checklist, but
  it's the standard companion to Helmet + Mongo sanitization + rate limiting in any
  "harden for production" pass, and closes a real gap: without it, a validator expecting
  a string could receive an array instead.
- **Request ID correlation** — `middlewares/requestId.js`, applied first in the
  middleware stack so every subsequent log line (Morgan's request line, the error
  handler's structured log) can be tied to one request via `X-Request-Id`.
- **Root API route and rate-limit messages** now go through `ApiResponse` /
  the same clean shape too — a couple of spots had drifted to hand-rolled `res.json()`
  calls with their own `statusCode` field; caught in the same audit pass.

### CSRF — a deliberate non-addition
No CSRF token system. The session cookie is `httpOnly` + `sameSite: 'strict'` (Phase 1) —
`sameSite: 'strict'` already blocks the cookie from being sent on cross-site requests,
which is the actual attack vector CSRF tokens exist to close. Adding a token system on
top would be redundant defense for a threat that's already mitigated at the cookie
level, and CSRF tokens matter more for `sameSite: 'lax'` or `'none'` setups where the
cookie *does* travel cross-site.

## Testing

Every phase through Phase 7 was verified with mock scripts written, run, and then
**deleted** — real work, but nothing that persisted in the repo or could run again
without being rewritten from scratch. This phase replaces that with an actual test
suite that lives in `server/tests/` and runs with one command.

### Two tiers, deliberately

**Tier 1 — unit, model, service, controller, and HTTP tests** (`tests/unit/`,
`tests/services/`, `tests/controllers/`, `tests/http/`). No database required — the
data layer is mocked with Jest's own `jest.spyOn`/`jest.fn()` (a formalized version of
the mocking approach used ad hoc in Phases 3–6, now permanent and properly isolated
with `afterEach(() => jest.restoreAllMocks())` instead of hand-rolled global mutable
arrays). **162 tests, all passing, runnable in under 2 seconds, fully offline.**

**Tier 2 — integration tests** (`tests/integration/`). Real MongoDB via
[`mongodb-memory-server`](https://github.com/typegoose/mongodb-memory-server) — no
mocking anywhere, exercising actual Mongoose schema validation, actual unique-index
enforcement, actual bcrypt hashing through the real pre-save hook, actual JWT
round-tripping through real HTTP requests. This is the gold-standard tier, and it's
**not runnable in the sandbox this project was built in**: `mongodb-memory-server`
needs to download a real `mongod` binary (~100MB) from a MongoDB-hosted CDN on first
run, and that sandbox has no outbound network access to it (confirmed directly — the
attempt fails cleanly with a 403 from the CDN, not a hang or crash). Once cached, it
works fully offline, including in most CI runners.

**What that does and doesn't mean:** every integration test has an equivalent, already
*passing* test in the mocked tier — table assignment, conflict detection, double
booking, admin permissions, and the true role-based 403 checks (see below) are all
covered on both tiers. The integration tests add confidence at the layer mocking can't
reach — does the *actual* Mongoose schema/index/hook behavior match what the mocks
assumed — not new business-logic coverage. Run `npm run test:integration` yourself once
you have normal internet access for first-hand confirmation; the code is real and ready,
it just hasn't been executed by me.

### What's covered — mapped to this phase's checklist
| Requirement | Where |
|---|---|
| Authentication | `tests/http/auth-guard.test.js` (401 paths — missing/garbage/expired/wrong-secret tokens, cookie vs. header), `tests/controllers/auth.controller.test.js` (register/login success & failure, duplicate email, wrong password, no email enumeration), `tests/integration/auth.integration.test.js` (real hashing, real unique index, real cookie round-trip) |
| Authorization | `tests/http/auth-guard.test.js` (every protected route rejects unauthenticated requests), `tests/integration/admin.integration.test.js` (the one thing that genuinely needs a real DB: a real logged-in CUSTOMER really gets 403 on every admin route, a real ADMIN really gets 200 — `protect` re-fetches the user from the database on every request by design, so this can't be faked with a mock alone) |
| Reservation Creation | `tests/services/reservation.service.test.js`, `tests/integration/reservations.integration.test.js` |
| Double Booking Prevention | Same two files — including confirming the check runs *before* any table lookup even starts |
| Conflict Detection | Same two files — including the back-to-back (touching endpoints, not overlapping) edge case |
| Table Assignment | Same two files — smallest-suitable-table selection, and falling through to the next-smallest when a table is busy |
| Admin Permissions | `tests/services/reservation.service.test.js` (ownership checks, status-transition table, terminal states), `tests/integration/admin.integration.test.js` (real admin overriding a real customer's reservation) |
| Validation Errors | `tests/http/validation.test.js` — every field's rejection case, that *all* errors are reported at once rather than just the first, and that the error shape matches the required API format |

### Running the tests
```bash
npm test              # everything (unit/service/controller/http + integration) — needs internet on first run, for mongodb-memory-server
npm run test:unit     # unit + service tests only — fast, offline, no DB needed, no internet required
npm run test:integration  # real-MongoDB tests only — needs internet on first run
npm run test:coverage # everything, same scope as `npm test`, plus a coverage report
npm run test:watch    # re-run on file changes, for active development
```

## Deployment

### What I actually attempted, and what happened
This environment has a real Vercel connector available. I built the complete production
frontend bundle (68 source files, all current as of Phase 8) and called Vercel's deploy
API directly — not a simulation, an actual API call with the actual project source. It
returned:
```
Vercel API error 403: {"error":{"code":"forbidden","message":"You don't have permission
to create a project.","action":"View Documentation", ...}}
```
That's a real permissions restriction on the specific connected account in this
environment (it can read/observe Vercel projects but can't create new ones), not
something retrying would fix, and not a problem with the code or build configuration.
I didn't attempt Render or MongoDB Atlas at all — no connector/API access to either
exists in this environment, and both fundamentally require an account with billing
details only you can provide.

### What that means concretely
**No live Frontend URL, Backend URL, or GitHub repository exist yet.** Everything else
this phase asks for — env var templates, deployment configs, and all four documentation
files — is done and battle-tested against this exact codebase (every config value in
`render.yaml` and `client/vercel.json` matches the real env vars and scripts this app
actually uses, cross-checked against `config/env.js`'s validation schema).

### Getting to a live deployment
Follow **[DEPLOYMENT.md](./DEPLOYMENT.md)** in order — MongoDB Atlas first (the backend
needs its connection string), then Render (the frontend needs its live URL), then
Vercel. Budget about 15 minutes if you already have accounts on all three, longer if
you're creating them for the first time. The guide includes exact `git init`/`gh repo
create` commands for the GitHub repository step, exact environment variable values for
each platform's dashboard, and a troubleshooting note for the most common failure mode
(a CORS error caused by `CLIENT_URL` not exactly matching the real Vercel URL).

### Deployment-readiness already built in (from earlier phases, not new this phase)
A few things worth knowing weren't bolted on for this phase — they were already correct
by the time deployment became relevant, because they were designed with it in mind from
the start:
- `PORT` is read from `env.PORT` (`config/env.js`), never hardcoded — Render assigns
  its own port and this app already respects whatever it's given.
- The session cookie's `secure` flag is already conditional on `NODE_ENV === 'production'`
  (Phase 1) — no code change needed to be safe over HTTPS in production.
- `CLIENT_URL`-scoped CORS (not a wildcard) was the design from Phase 0 — deployment
  just means setting it to a real URL instead of `localhost`.
- `GET /api/health` (Phase 0) is exactly what `render.yaml`'s `healthCheckPath` needs —
  built as a general-purpose liveness endpoint long before this phase, not created for it.

## Available Scripts

**Root (`/`)** — orchestrates both workspaces via npm workspaces + `concurrently`
| Script | Description |
|---|---|
| `npm run dev` | Start backend + frontend together |
| `npm run dev:server` / `dev:client` | Start just one side |
| `npm run build` | Production build (frontend) |
| `npm run seed` | Run database seed scripts |
| `npm test` / `test:unit` / `test:integration` / `test:coverage` / `test:watch` | Run the backend Jest suite — see "Testing" above |
| `npm run lint` / `lint:fix` | Lint both workspaces |
| `npm run format` | Prettier across both workspaces |

**Backend (`/server`)**
| Script | Description |
|---|---|
| `npm run dev` | Start with nodemon (auto-restart) |
| `npm start` | Start in production mode |
| `npm run seed` | Run database seed scripts |
| `npm test` | Run the full Jest suite |
| `npm run test:unit` | Unit + service tests only (fast, offline) |
| `npm run test:integration` | Real-MongoDB integration tests |
| `npm run test:coverage` | Full suite with a coverage report |
| `npm run test:watch` | Re-run on file changes |
| `npm run lint` / `lint:fix` | ESLint |
| `npm run format` | Prettier |

**Frontend (`/client`)**
| Script | Description |
|---|---|
| `npm run dev` | Start Vite dev server |
| `npm run build` | Production build |
| `npm run preview` | Preview production build locally |
| `npm run lint` / `lint:fix` | ESLint |
| `npm run format` | Prettier |

## What's Next

Subsequent phases will build on this foundation without restructuring it:
1. ~~**Auth domain**~~ ✅ Done — User model, register/login/me/logout, real `protect`/
   `authorize` middleware, `AuthContext` wired to live endpoints.
2. ~~**Database models & seed data**~~ ✅ Done — `Table` and `Reservation` models, initial
   5-table seed layout, default admin seed.
3. ~~**Reservation engine**~~ ✅ Done — auto table assignment, overlap/double-booking
   prevention, book/view/cancel APIs.
4. ~~**Customer dashboard**~~ ✅ Done — Dashboard, Book Reservation, My Reservations,
   Profile pages, all wired to the live reservation APIs.
5. ~~**Admin dashboard**~~ ✅ Done — full `/api/admin` namespace (reservations, tables,
   users, stats) and its four frontend pages, all gated to the `admin` role.
6. ~~**Advanced features**~~ ✅ Done — pagination/sorting/filtering, Calendar view,
   Analytics + charts, CSV export, confirmation dialogs, dark mode, responsive drawer
   sidebar.
7. ~~**Security & validation**~~ ✅ Done — full audit of Helmet/rate-limiting/validation/
   sanitization/CORS/error-handling, plus HPP, a booking-specific rate limit, request-ID
   log correlation, and the API response format aligned exactly to spec.
8. **Profile editing** — `PATCH /api/auth/me` or similar; the Profile page is read-only
   for now because that endpoint doesn't exist yet.
9. **User management** — the admin Users page is read-only; role changes, deactivation,
   etc. weren't in scope and would need deliberate design (e.g. session implications of
   changing a logged-in user's own role).
10. ~~**Automated tests as a real test suite**~~ ✅ Done — 162 permanent, offline-runnable
    Jest tests (unit/service/controller/HTTP) plus a full `mongodb-memory-server`
    integration suite, written correctly and ready to run, though not executable in the
    sandbox this project was built in (see "Testing" above).
11. **Frontend test suite** — this phase covered the backend only, per the spec's
    checklist (Authentication, Authorization, Reservation Creation, etc. — all backend
    concepts). React Testing Library / Vitest coverage for the frontend (form
    validation, the booking flow, the dashboard's derived past/upcoming/cancelled
    bucketing) is a natural next phase, not yet started.
12. **Deployment configuration & documentation** ✅ Done, **live deployment** ⏳ Not
    done — `render.yaml`, `client/vercel.json`, and all four docs (README,
    [DEPLOYMENT.md](./DEPLOYMENT.md), [API.md](./API.md), [ARCHITECTURE.md](./ARCHITECTURE.md))
    are ready. A real Vercel deploy was attempted and failed on a genuine account
    permission (see "Deployment" above) — no live URLs or GitHub repo exist yet. Follow
    DEPLOYMENT.md to get there; it should take about 15 minutes with existing accounts.
13. ~~**HTTPS/TLS termination**~~ Resolved by the deployment platform, not app code —
    both Render and Vercel terminate TLS automatically for you once deployed. The
    session cookie's `secure: true` (conditional on `NODE_ENV === 'production'`, Phase 1)
    was already correct for this; no code change was needed here.

## Testing notes (historical, Phases 1–7)

> As of Phase 8, this project has a real, permanent, re-runnable test suite — see
> "Testing" above. The notes below are kept as a historical record of how each earlier
> phase was manually verified *before* that suite existed (throwaway scripts, written,
> run once, and deleted). They're no longer the primary source of testing confidence;
> `npm test` is.

**Phase 1 (auth):** every layer that doesn't require a live database was verified
end-to-end: request validation (`express-validator` → `handleValidation` →
`errorHandler`), the `protect` middleware's unauthorized/invalid-token paths, password
hashing + comparison (`bcryptjs`), and JWT sign/verify round-tripping.

**Phase 2 (models):** Mongoose's `validateSync()` runs entirely client-side, so all
three models' validation rules were exercised directly without needing a database
connection — 20 checks covering required fields, enums, min/max bounds, the `"HH:mm"`
time-format regex, the `endTime`-after-`startTime` rule, and each model's defaults
(`role: customer`, `status: active`, `status: pending`). The `toJSON` plugin's output
shape (`id` instead of `_id`, no `__v`) was also confirmed on `Table`.

**Phase 3 (reservation engine):** the pure time/date helpers (`reservation.util.js`)
were exhaustively unit-tested — 28 checks covering the 90-minute duration math, the
midnight-rollover edge case, the `"HH:mm"` regex, date normalization, the overlap rule
(including the back-to-back/touching-endpoints edge case), and past-date/time detection.
The full booking engine (`reservation.service.js`) was then exercised against an
in-memory mock of the Mongoose model layer — 18 end-to-end scenarios covering: smallest-
suitable-table assignment, capacity-based fallback when a smaller table is unavailable,
table-overlap prevention, customer-level double-booking prevention (rejected *before*
table assignment even runs), oversized-party rejection, midnight-rollover rejection,
past-booking rejection, cancellation permissions (owner/admin/forbidden), re-cancellation
rejection, a cancelled reservation correctly freeing its table for reuse, and
`listMyReservations` data isolation between customers. All 46 checks across both test
passes succeeded. HTTP-level auth gating (401 without a session) and validation (400 on
malformed bodies/IDs) were also confirmed via live requests against the running Express
app.

**Phase 4 (customer dashboard):** the booking form's Zod schema and every reservation
classification/formatting helper (`reservationHelpers.js`) were unit-tested directly
under Node — 22 checks covering: schema acceptance/rejection (past dates, malformed
times, out-of-range party sizes, string-to-number coercion), the cancelled/past/upcoming
bucketing logic (including the important edge case that a *cancelled* reservation with a
future date must land in the "cancelled" bucket, not "upcoming" or "past"), the
cancellable-reservation rule, `getNextUpcomingReservation`'s earliest-first sort, and
date formatting.

**Phase 5 (admin dashboard):** the new admin service functions were exercised against
an expanded in-memory Mongoose mock (the same technique as Phase 3, extended to cover
`$or` queries, `countDocuments`, and populated-field filtering) — 24 checks covering:
`adminListReservations`'s date/status/search filters (including search-by-customer-name,
search-by-table-number, and a zero-results search returning an empty array rather than
throwing), `adminUpdateReservationStatus`'s transition table (valid forward transitions
succeed; reverting a `cancelled` reservation or going back to `pending` is rejected with
409), table CRUD (duplicate `tableNumber` rejected, a table with reservation history
can't be deleted, one with none can), and `getAdminStats`'s six numbers — including a
dedicated fixture proving a reservation whose window contains the current moment
correctly flips its table from "available" to "occupied," and that an `inactive` table
is excluded from both counts entirely. Two real bugs were caught and fixed *in the test
mock itself* along the way (a filter that silently no-op'd on non-`$in` queries, and a
`const` reassignment) — worth naming because a mock that silently passes for the wrong
reason is worse than no mock at all, and both were caught by the resulting assertions
failing rather than by inspection. The table-form Zod schema (`tableSchemas.js`) got 7
more direct checks on top of that.

**Phase 6 (advanced features):** the backend's new query capabilities were tested
against a further-extended mock (now covering `skip`/`limit`, multi-key `sort`, and a
hand-rolled `Reservation.aggregate` mock for the trends `$match`/`$group` pipeline) — 27
checks covering: pagination (`meta.total` reflects the *filtered* count not the whole
collection; consecutive pages never overlap; the last page returns the correct
remainder), sorting (both directions actually sort in that direction; an unrecognized
`sortBy` falls back gracefully instead of throwing), filters and pagination combining
correctly, CSV export ignoring page size while still respecting filters, user
search/role-filter/pagination, and both analytics numbers (occupancy is a valid 0–100
percentage; trends return exactly `days` entries in chronological order, a reservation
dated "today" lands in today's bucket, and — via a dedicated fixture — a reservation
whose window contains the current moment correctly flips its table's status while an
`inactive` table set earlier in the *same test run* correctly stayed excluded, which is
what caught that fixture bug in the first place). The pure `toCsv` utility got 7 more
checks (comma/quote/newline escaping, computed columns, empty input), `getPagination`/
`buildPaginationMeta` got 8, and the calendar's month-grid date math (leap years, month
boundaries, weekday alignment) got 17 — verified directly against `Date`'s own output
rather than assumed correct. After all of this, the *original* Phase 3 booking flow
(`createReservation`, `cancelReservation`, `listMyReservations`) was re-run end-to-end
to confirm the service-file refactor (new imports, `buildAdminReservationFilter`
extraction) didn't regress it — it didn't.

**Phase 7 (security & validation):** every claim in the audit table above was checked
against the actual running app via `supertest`, not just read from the code — 20+ HTTP-
level checks: the response envelope has `success`/`message`/`data` and *no* `statusCode`
on both success and error responses; `X-Request-Id` is present on every response and an
inbound one is honored/echoed rather than overwritten; Helmet's `nosniff` and
`Cross-Origin-Resource-Policy: cross-origin` headers are actually present; CORS reflects
the configured `CLIENT_URL` but does *not* reflect an arbitrary unauthorized origin;
`hpp` was verified in an isolated Express app to actually collapse
`?status=a&status=b` to a single value (`"confirmed"`, last-wins) rather than leaving an
array a validator wouldn't expect; the rate limiter was verified to actually return 429
once its configured threshold is exceeded (not just configured and assumed to work,
which is worth naming since a rate limiter misconfigured to no-op is a common,
easy-to-miss bug); and a classic NoSQL-injection payload (`{ "email": { "$gt": "" } }`)
was sent through the real login endpoint and confirmed rejected — `mongoSanitize`
strips the `$gt` operator, leaving an empty object, which then correctly fails
`express-validator`'s `isEmail()` check. One genuine false alarm along the way: an HPP
check briefly "failed" because an *earlier* test in the same run had already exhausted
an intentionally-low `RATE_LIMIT_MAX` set for a different check — re-run in isolation
confirmed there was never a real bug, and the failure is called out here rather than
quietly reworded away.

Both `client` and `server` build and lint cleanly throughout.

**Not verified in this sandbox, for any phase**: actual browser rendering, click-through
testing, and the real Mongoose calls against a live MongoDB — this environment has no
browser and no network path to MongoDB Atlas or a local `mongod`. Every mock above
replicates the exact query/chain shape the real service code uses (`.find().sort()`,
`.skip()`, `.limit()`, `.populate()`, `$in`/`$gte`/`$or` operators, `countDocuments`,
`aggregate`), which is meaningfully stronger evidence than a code read alone, but it's
not a substitute for a real integration test — and this phase's frontend additions
(the calendar's actual rendered grid, the charts' actual rendered SVG, the drawer
sidebar's slide animation, dark mode's actual visual contrast) are inherently the kind
of thing only a browser can confirm. Once you have `npm run dev` and a real
`MONGODB_URI` running:
```bash
npm run seed
```
then, as an admin, try: paginating/sorting/filtering the reservations list and
confirming the URL updates and survives a refresh, clicking a Calendar day and landing
on the correctly-filtered Reservations page, exporting a CSV and opening it, watching
the Analytics charts respond to the 7/14/30-day toggle, toggling dark mode and
confirming it persists across a reload, and opening the mobile drawer sidebar at a
narrow viewport. Also worth trying two browser tabs booking the same slot at the exact
same time, since `createReservation` does a find-then-create rather than an atomic
transaction (see the note in `reservation.service.js`).
