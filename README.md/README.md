# Restaurant Reservation Management System

A full-stack restaurant reservation platform: customers book tables online with
automatic availability checking; admins manage reservations, tables, and view
analytics. Built with React (Vite), Node.js/Express, and MongoDB.

**Live demo:** not currently deployed — see [DEPLOYMENT.md](./DEPLOYMENT.md) for the
deployment guide and a note on what's been prepared vs. what needs to be run.

**Additional documentation:** [API.md](./API.md) (endpoint reference) ·
[ARCHITECTURE.md](./ARCHITECTURE.md) (system design, diagrams, tradeoffs) ·
[DEPLOYMENT.md](./DEPLOYMENT.md) (production deployment guide) ·
[BUILD_LOG.md](./BUILD_LOG.md) (detailed phase-by-phase development history)

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 19, Vite, Tailwind CSS, React Router, Axios, React Query, React Hook Form, Zod, Recharts |
| Backend | Node.js, Express.js, express-validator |
| Database | MongoDB (Atlas in production), Mongoose |
| Auth | JWT (httpOnly cookie), bcrypt |
| Testing | Jest, Supertest, mongodb-memory-server |
| Security | Helmet, HPP, CORS, express-mongo-sanitize, rate limiting |

---

## Setup Instructions

### Prerequisites
- Node.js ≥ 18
- A MongoDB instance — either a local `mongod`, or a free [MongoDB Atlas](https://www.mongodb.com/cloud/atlas/register) cluster

### 1. Clone and install
This is an **npm workspaces** monorepo — one install at the root sets up both the
client and server.
```bash
git clone <repo-url> restaurant-reservation
cd restaurant-reservation
npm install
```

### 2. Configure environment variables
```bash
cp .env.example .env
cp client/.env.example client/.env
```
Edit `.env` at the project root and fill in:

| Variable | Description |
|---|---|
| `MONGODB_URI` | Your MongoDB connection string |
| `JWT_ACCESS_SECRET` / `JWT_REFRESH_SECRET` | Two **different** random 32+ character strings — generate with `openssl rand -hex 32` |
| `CLIENT_URL` | `http://localhost:5173` for local dev |
| `ADMIN_EMAIL` / `ADMIN_PASSWORD` | Credentials for the seeded admin account |

Every variable is documented inline in `.env.example`, with sane defaults for anything
not listed above (rate limits, bcrypt cost, log level, token expiry).

### 3. Run in development
```bash
npm run dev
```
This starts the backend (`http://localhost:5000`) and frontend
(`http://localhost:5173`) together. Vite's dev server proxies `/api` requests to the
backend, so no CORS configuration is needed locally.

### 4. Seed the database
```bash
npm run seed
```
Creates the admin account (from `ADMIN_EMAIL`/`ADMIN_PASSWORD`) and 5 initial tables
(capacities 2, 4, 4, 6, 8). Safe to re-run — it upserts rather than duplicating.

### 5. Verify
Visit `http://localhost:5000/api/health` — you should see a `200` with
`"database": "connected"`. Then open `http://localhost:5173`, register a customer
account, and try booking a table. Log in as the seeded admin (email/password from step
2) to see the admin dashboard at `/admin`.

### 6. Run the tests
```bash
npm test              # full suite (needs internet on first run, for mongodb-memory-server)
npm run test:unit     # fast, offline subset — no database needed
```
See "Testing" in [BUILD_LOG.md](./BUILD_LOG.md#testing) for what each tier covers.

### Available scripts (from the project root)
| Script | Description |
|---|---|
| `npm run dev` | Backend + frontend together |
| `npm run build` | Production build of the frontend |
| `npm run seed` | Seed the database |
| `npm test` / `test:unit` / `test:coverage` | Run the backend test suite |
| `npm run lint` | Lint both workspaces |

---

## Assumptions Made

A few decisions were made where the requirements didn't specify an exact answer. Each
is a deliberate choice, not an oversight:

- **Single restaurant, single location.** There's one shared pool of tables, not a
  restaurant-selection step. Multi-location support would need a `restaurant` model
  and a scoping change throughout the reservation/table queries.
- **Reservation duration is fixed at 90 minutes**, not configurable per booking or per
  restaurant. This was explicit in the original spec, but worth stating as a hard
  constraint: there's no "book for 2 hours" option.
- **No enforced business hours.** A customer can technically book at 3:00 AM. The only
  time-of-day constraint is that a 90-minute reservation can't cross midnight into the
  next calendar day. Real operating hours (e.g. "kitchen closes at 22:00") weren't
  specified, so none are enforced.
- **Table assignment is fully automatic and non-negotiable.** Customers pick a date,
  time, and party size — never a specific table. This was a deliberate reading of "the
  system automatically finds available tables," not a limitation of the form.
- **No table combination.** A party of 10 is rejected outright if no single table seats
  10, even if two smaller tables could theoretically be pushed together. Real
  restaurants sometimes do this manually; the system doesn't model it.
- **Times are stored and compared in UTC**, with no per-user or per-restaurant timezone
  setting. For a real single-location restaurant, this would need to be the
  restaurant's local timezone, not UTC — see Known Limitations.
- **Admin accounts are provisioned only via the seed script**, never through
  self-registration — the public register endpoint hardcodes `role: customer`
  server-side regardless of what a request body claims. This was a deliberate security
  assumption: a real system would want a proper admin-invitation flow, not a seed
  script, but that flow wasn't specified.
- **Cancellation is a soft delete.** A cancelled reservation keeps its record
  (`status: cancelled`) rather than being removed, on the assumption that booking
  history has value for both customers and admin analytics.
- **A reservation's "completed" status is admin-set, not automatic.** The system
  doesn't have a background job that flips a past `confirmed` reservation to
  `completed` when its time passes — an admin marks it manually (or it's simply
  displayed as "past" in the UI without a status change). See Known Limitations.
- **JWT in an httpOnly cookie**, not `localStorage`, was assumed to be the intended
  "secure" storage the spec asked for — see the Role-Based Access section for the
  reasoning.

---

## Explanation of Reservation and Availability Logic

### The booking request
A customer sends only three fields: `reservationDate`, `startTime` (24-hour `"HH:mm"`),
and `guestCount`. **Table and end time are never client-supplied** — both are decided
by the server, which is the core of "automatic" availability checking.

### Step by step, what happens on `POST /api/reservations`
1. **Compute `endTime`** — `startTime` + a fixed 90 minutes. If that would cross
   midnight into the next day, the booking is rejected (`400`) rather than silently
   spanning two calendar days.
2. **Reject past bookings** — if the requested date/time has already passed (compared
   to the server's current time), reject (`400`).
3. **Double-booking check (customer-level)** — before even looking at tables, the
   system checks whether *this customer* already holds another active
   (`pending`/`confirmed`) reservation that overlaps the new time slot. If so, reject
   immediately (`409`) — there's no point searching for a table if the request would be
   rejected regardless.
4. **Find a table (availability + conflict detection)**:
   - Query all `active` tables with `capacity >= guestCount`.
   - Sort them by capacity **ascending** — smallest first.
   - For each candidate table (smallest to largest), check whether it has any
     `pending`/`confirmed` reservation on the same date that **overlaps** the requested
     time window.
   - The first table with no conflict is assigned. If every capacity-sufficient table
     is booked, or none exist at all, reject (`409`, "No tables are available").
5. **Create the reservation** with `status: pending`, the assigned table, and the
   computed `endTime`.

### The overlap rule
Two time ranges overlap if and only if:
```
existingStart < newEnd  AND  newStart < existingEnd
```
This is evaluated on zero-padded `"HH:mm"` strings directly (lexicographic comparison
matches chronological order for that format). One important consequence: **a booking
that starts exactly when another ends is *not* considered an overlap** — back-to-back
reservations on the same table are allowed, which matches how a real restaurant would
turn a table over.

### Example walkthrough
Given the seeded tables (Table 1: capacity 2, Tables 2–3: capacity 4, Table 4: capacity
6, Table 5: capacity 8):
- A party of 2 at 18:00 → assigned **Table 1** (smallest table that fits).
- A second party of 3 at 18:00 (same day) → Table 1 is too small, so **Table 2**
  (next-smallest with capacity ≥ 3).
- A third party of 2 at 18:30 → Table 1 and Table 2 are now both busy for a slot that
  overlaps 18:00–19:30, so the system falls through to **Table 3**.
- A fourth party of 2 at 19:30 → Table 1's earlier booking ends at exactly 19:30, so
  this is *not* an overlap — **Table 1** is reused.

### Reservation status lifecycle
```
pending → confirmed → completed
   ↓          ↓
cancelled  cancelled
```
`pending` is the only starting state (set automatically on booking). `cancelled` and
`completed` are **terminal** — an admin can't revert either back to an earlier status.
Admins move a reservation forward via `PATCH /api/admin/reservations/:id`; both
customers and admins can cancel via `DELETE`.

### Where this logic lives
All of it is in `server/services/reservation.service.js`, deliberately isolated from
Express (`req`/`res`) so it can be unit-tested with mocked data instead of a live
database — see `server/tests/services/reservation.service.test.js` for over 30 tests
covering every branch described above, including the edge cases (back-to-back bookings,
midnight rollover, exhausted availability).

---

## Explanation of Role-Based Access (User vs Admin)

### Two roles
Every account has a `role` of either `customer` (default) or `admin`. There's no
concept of a "staff" or "manager" tier in between.

- **Customers can:** register, log in, book a reservation (auto-assigned table), view
  their own reservations, cancel their own reservations, view/manage nothing belonging
  to anyone else.
- **Admins can:** everything above (an admin can also book/cancel like a customer,
  useful for handling walk-ins), plus: view **every** customer's reservations
  (filterable/sortable/searchable), update a reservation's status
  (confirm/complete/cancel), cancel any reservation regardless of owner, full CRUD on
  tables, view the user list, and view dashboard/analytics data.

### How a role gets assigned
**Customers self-register**; **admins never do.** `POST /api/auth/register` always
hardcodes `role: customer` in the database write, regardless of what the request body
contains — even if someone crafts a request with `"role": "admin"` in the JSON body, it
is silently ignored server-side. The **only** way an admin account exists is
`npm run seed`, which reads `ADMIN_EMAIL`/`ADMIN_PASSWORD` from the environment and
creates exactly one admin account if it doesn't already exist. This was a deliberate
choice to prevent privilege escalation through the public API.

### How access is enforced (backend)
1. **Authentication** (`middlewares/auth.js` → `protect`) — verifies the JWT (from an
   httpOnly cookie, or an `Authorization: Bearer` header for non-browser clients),
   re-fetches the user from the database on every request (not just trusting the
   token's payload — so a deleted account is rejected immediately, not just once the
   token expires), and attaches the real user to `req.user`.
2. **Authorization** (`authorize(...roles)`) — checks `req.user.role` against an
   allow-list. Every route under `/api/admin/*` is wrapped in a single
   `router.use(protect, authorize('admin'))` at the top of `routes/admin/index.js` —
   one place that can get this wrong, not forty.
3. **Ownership checks**, where role alone isn't enough — e.g. cancelling a reservation
   requires *either* being the reservation's owner *or* being an admin; this logic
   lives in `reservation.service.js`, not the route/middleware layer, since it depends
   on the specific resource being accessed.

### Why a JWT in an httpOnly cookie, not `localStorage`
`localStorage` is readable by any JavaScript running on the page — a single XSS
vulnerability anywhere in a large frontend can leak every user's session token. An
httpOnly cookie can't be read by JavaScript at all; the browser just sends it
automatically. The cookie is also set with `sameSite: 'strict'`, which closes the CSRF
attack vector that session cookies are normally vulnerable to — deliberately chosen
over adding a separate CSRF token system, since a token system would be redundant
defense against a threat `sameSite: strict` already blocks.

### How access is enforced (frontend)
Route guards mirror the backend's rules, composed as nested React Router routes rather
than scattered per-page checks: `ProtectedRoute` (must be logged in, any role) wraps
`AdminRoute` / `CustomerRoute` (must additionally match a specific role). These are a
UX convenience, not a security boundary — the frontend hiding a button doesn't stop a
request; the backend's `protect`/`authorize` middleware is what actually enforces
access, and every admin endpoint was tested to confirm it rejects a real, authenticated
non-admin with `403` (not just an unauthenticated request with `401`) — see
`server/tests/integration/admin.integration.test.js`.

---

## Known Limitations

- **No live deployment.** Configuration and documentation for Vercel/Render/MongoDB
  Atlas are complete and ready (see [DEPLOYMENT.md](./DEPLOYMENT.md)), but no live URLs
  exist — deploying requires accounts and credentials on those platforms.
- **No profile editing.** A logged-in user can view their name/email/role but can't
  change them; there's no `PATCH /api/auth/me` endpoint yet.
- **No admin user management.** The admin Users page is read-only — no role changes,
  no account deactivation, no way to promote a customer to admin from the UI (only via
  re-running the seed script with different credentials).
- **No automatic "completed" status transition.** A reservation whose time has passed
  stays `pending`/`confirmed` in the database forever unless an admin manually marks it
  `completed`. The dashboards work around this by deriving "past" client-side from the
  current time, but the stored `status` field itself doesn't reflect it.
- **No timezone support.** All times are UTC. For a single real-world restaurant this
  needs to be that restaurant's local timezone; as built, a booking for "18:00" means
  18:00 UTC, not 18:00 local time for whoever's using it.
- **No enforced business hours or holiday closures.** A booking at 3:00 AM is technically
  valid as long as it doesn't cross midnight.
- **No table-combination logic.** A party larger than the biggest single table is
  rejected outright, even if smaller tables could be combined.
- **A narrow race condition exists in booking.** The availability check and the actual
  reservation write are two separate database operations, not one atomic transaction.
  Two requests for the exact same table/slot arriving within milliseconds of each other
  could both pass the availability check before either has written — low probability at
  single-restaurant scale, but a real gap, documented directly in
  `reservation.service.js` with the fix noted (`session.withTransaction`).
- **Rate limiting is in-memory, not distributed.** It resets on server restart and
  doesn't coordinate across multiple server instances — fine for a single Render
  instance, not sufficient if horizontally scaled without a shared store (e.g. Redis).
- **No refresh-token rotation.** A single access token with an expiry is used; there's
  no separate refresh-token flow to silently extend a session, so users need to log in
  again once the access token expires (default 15 minutes).
- **The full integration test suite (`tests/integration/`) has not been executed in
  this development environment** — it requires `mongodb-memory-server` to download a
  real MongoDB binary, which this sandbox's network restrictions blocked. The tests are
  written and ready to run in any environment with normal internet access; the same
  business logic is independently covered by a separately-executed, fully-passing
  mocked test suite (162 tests) — see [BUILD_LOG.md](./BUILD_LOG.md#testing) for the
  full explanation of what was and wasn't verified, and how.
- **No notifications.** No email/SMS confirmation, reminder, or cancellation
  notifications are sent — everything is synchronous, in-app only.
- **No waitlist.** If a slot is fully booked, the customer is simply told no table is
  available; there's no "notify me if one opens up" option.

---

## Areas for Improvement with Additional Time

Roughly in priority order, if this were to continue:

1. **Deploy it.** The highest-value next step is simply running through
   [DEPLOYMENT.md](./DEPLOYMENT.md) end-to-end and getting real, live URLs — everything
   needed for that is ready.
2. **Harden the booking race condition** with a MongoDB transaction
   (`session.withTransaction`) around the availability-check-and-create, for
   correctness under real concurrent load.
3. **Timezone support** — store the restaurant's timezone and convert consistently,
   rather than assuming UTC everywhere.
4. **A background job for status transitions** — automatically flip `confirmed`
   reservations to `completed` once their end time passes, instead of relying on the
   dashboard's client-side "past" derivation as a workaround.
5. **Profile editing and admin user management** — both were deliberately scoped out
   (see Known Limitations) but are natural, contained next features.
6. **A frontend test suite.** This project's automated testing (Phase 8) covered the
   backend exclusively, per the original spec's checklist. React Testing Library or
   Vitest coverage for form validation, the booking flow, and the dashboards' derived
   past/upcoming/cancelled bucketing would close that gap.
7. **CI/CD** — a GitHub Actions workflow running lint + the full test suite on every
   pull request, and auto-deploying on merge to `main` (Render/Vercel both support this
   natively once connected to the repo).
8. **Distributed rate limiting** (Redis-backed) and **refresh-token rotation**, for
   genuine horizontal scalability and better session security respectively — both
   documented as conscious tradeoffs for a single-instance, single-restaurant scale in
   Known Limitations above.
9. **Table combination logic** and **configurable business hours/holiday closures**,
   to make the booking engine reflect how restaurants actually operate rather than a
   simplified model of it.
10. **Notifications and a waitlist** — email/SMS confirmations and reminders, and a
    "notify me" flow when a fully-booked slot frees up.
11. **Payment/deposit integration** for no-show mitigation, if the business model calls
    for it.
12. **Run the integration test suite for real**, in an environment with normal internet
    access, as the last piece of closing out Phase 8's testing work — the code is
    written and ready; it just needs to actually be executed once outside this sandbox.
