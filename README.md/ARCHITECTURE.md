# Architecture Documentation

## System overview

```mermaid
flowchart LR
    subgraph Client["Browser"]
        UI["React SPA (Vite)"]
    end

    subgraph Vercel["Vercel"]
        UI
    end

    subgraph Render["Render"]
        API["Express API"]
    end

    subgraph Atlas["MongoDB Atlas"]
        DB[("MongoDB")]
    end

    UI -- "HTTPS + httpOnly cookie" --> API
    API -- "Mongoose" --> DB
```

Three independently-deployed pieces, each replaceable without touching the others:
- **Frontend** — a Vite-built React SPA, static files served from Vercel's CDN.
- **Backend** — a stateless Express API on Render. Stateless specifically so it can be
  horizontally scaled (multiple instances) without session-affinity concerns — the only
  state is the JWT in the request, not anything held in server memory.
- **Database** — MongoDB Atlas, the only stateful piece.

## Request flow (a booking, end to end)

```mermaid
sequenceDiagram
    participant U as Browser
    participant A as Express API
    participant M as Middleware chain
    participant S as reservation.service
    participant D as MongoDB

    U->>A: POST /api/reservations {date, startTime, guestCount}
    A->>M: helmet, cors, mongoSanitize, hpp, rateLimiter
    M->>M: protect (verify JWT, load user)
    M->>M: express-validator (format/range checks)
    M->>S: createReservation(customerId, body)
    S->>S: computeEndTime (+90min), reject if past/midnight-crossing
    S->>D: check customer's own reservations for overlap
    D-->>S: none found
    S->>D: find ACTIVE tables, capacity >= guestCount, sorted ascending
    D-->>S: candidate tables
    S->>D: find conflicting reservations on those tables
    D-->>S: none found (or the busy ones, which get skipped)
    S->>D: Reservation.create(...)
    D-->>S: created document
    S-->>A: populated reservation
    A-->>U: 201 {success, message, data: {reservation}}
```

## Backend: layered architecture

```
routes/  →  validators/  →  controllers/  →  services/  →  models/
```

- **`routes/`** — thin. Wires a URL+method to a validator chain and a controller
  function. No logic lives here.
- **`validators/`** — `express-validator` chains. Structural correctness only (is this
  an email, is this a positive integer) — never business rules.
- **`controllers/`** — thin. Extract request data, call a service, wrap the result in
  `ApiResponse`. No business logic, no direct Mongoose calls (with one deliberate
  exception — see "Where auth logic lives" below).
- **`services/`** — where the actual business logic lives: the booking engine's
  table-assignment and overlap-prevention algorithms, admin permission checks,
  status-transition rules, analytics aggregation. Framework-agnostic — no `req`/`res`
  anywhere in this layer, which is what makes it possible to unit-test with mocked
  models instead of a live database (see `server/tests/services/`).
- **`models/`** — Mongoose schemas. Validation that belongs to the *data*, not a
  specific request (field types, required-ness, enums) lives here; validation that
  belongs to a specific *action* (can this customer book this slot right now) lives in
  services.

**Where auth logic lives, and why it's the one exception**: `auth.controller.js` talks
to the `User` model directly rather than through a separate `auth.service.js`. Every
other domain (reservations, tables, users, dashboard, analytics) has a service layer;
auth doesn't, because register/login are two simple, self-contained operations with no
cross-cutting logic to share — introducing a service layer for two functions would be
indirection without payoff. This is a deliberate inconsistency, not an oversight, and
it's called out explicitly here and in the test suite rather than left for someone to
discover and wonder about.

### Middleware stack (in order, `server/app.js`)

1. `requestId` — assigns/honors `X-Request-Id`, so every subsequent log line for a
   request can be correlated.
2. `helmet` — security headers, with an explicit `Cross-Origin-Resource-Policy:
   cross-origin` override (this API is deliberately consumed by a separate frontend
   origin).
3. `cors` — scoped to exactly `CLIENT_URL`, credentials enabled (required for the
   httpOnly cookie).
4. `mongoSanitize` — strips `$`/`.` operators from input before anything touches a
   query.
5. `hpp` — collapses duplicate query params to a single value.
6. Body parsing, cookies, compression.
7. `morgan` → `winston` — structured request logging.
8. `apiLimiter` — general rate limit on all of `/api`.
9. Routes.
10. `notFound` → `globalErrorHandler` — must be last; catches everything that fell
    through.

## Frontend: structure

```
services/  →  hooks/  →  pages/ + components/
```

- **`services/`** — one file per backend resource, thin Axios wrappers. Auth's service
  returns the raw API envelope (the caller unwraps `.data`); every other service
  pre-unwraps to the entity/array directly, since that's what React Query's `data`
  should be — deliberately inconsistent with auth for the same reason noted above (two
  different consumption patterns, chosen per-case rather than forcing one convention
  everywhere).
- **`hooks/`** — React Query wrappers (`useMyReservations`, `useAdminReservations`,
  etc.) plus a few plain utility hooks (`useDebouncedValue`, `useConfirmDialog`).
  Mutation hooks invalidate the relevant query key on success, so the UI updates
  without a manual refetch.
- **`context/`** — two providers: `AuthContext` (session state, restored on load via
  `GET /me`) and `ThemeContext` (dark mode, persisted to `localStorage`).
- **`routes/`** — `ProtectedRoute` (any authenticated user) wraps `AdminRoute` /
  `CustomerRoute` (role-gated), composed as nested React Router routes rather than
  per-page checks.
- **`components/ui/`** — generic, reusable, no business logic (`Button`, `Modal`,
  `FormInput`, `Pagination`, `ConfirmDialog`, `Skeleton`, `EmptyState`). Every one is
  dark-mode aware.
- **`components/admin/`, `components/dashboard/`, `components/reservations/`** —
  feature-specific composition of the above.

## Key design decisions and their tradeoffs

| Decision | Why | Tradeoff accepted |
|---|---|---|
| JWT in an httpOnly cookie, not `localStorage` | `localStorage` is readable by any JS on the page — one XSS bug leaks every session. httpOnly cookies can't be read by JS at all. | Slightly more setup (CORS `credentials: true`, cookie parsing) than a bearer-token-in-localStorage approach |
| `sameSite: strict` cookie, no CSRF token system | Strict already blocks the cookie on cross-site requests — the actual vector CSRF tokens exist to close | A token system would be pure redundant defense here; documented as a deliberate non-addition in the README rather than an oversight |
| Table/end-time auto-assigned server-side, never client-supplied | The whole point of "smart" reservation is the server doing the assignment; trusting a client-supplied table would also reopen every conflict-prevention guarantee | The booking form is simpler (3 fields, not 5) but less flexible — no "I want table 4 specifically" option |
| Reservation cancellation is a soft delete (`status` field), not a row removal | Preserves history for both the customer and the admin dashboards/analytics | Cancelled reservations remain in the collection forever (no archival/purge strategy yet) |
| Two service-layer testing tiers (mocked + real-DB integration) instead of one | Mocked tests are fast and need no infrastructure, so they run everywhere including this sandbox; integration tests catch what mocks structurally can't (real schema/index/hook behavior) | The integration tier needs a real environment to execute — see `server/tests/integration/` header comments and [BUILD_LOG.md](./BUILD_LOG.md#testing) |
| Booking check-then-create is not wrapped in a DB transaction | Simpler code; the probability of two customers racing for the exact same table/slot within milliseconds is low at single-restaurant scale | A genuine (if narrow) race window exists — documented directly in `reservation.service.js` with the fix (`session.withTransaction`) noted for whoever hardens this for higher-concurrency use later |

## Deployment topology

See [`DEPLOYMENT.md`](./DEPLOYMENT.md) for the full walkthrough. Summary:

- **Vercel** builds `client/` (`vite build`) and serves the static output from its CDN.
  `client/vercel.json` adds the SPA rewrite rule React Router's client-side routing
  needs.
- **Render** runs `server/` as a persistent Node process (`npm start` → `node
  server.js`). `render.yaml` at the repo root is a Blueprint Render reads automatically,
  defining the build/start commands and required env vars.
- **MongoDB Atlas** is the only stateful component; both Render and any local dev
  environment connect to the same connection-string pattern (`config/db.js`).

Environment variables are the seam between all three — `CLIENT_URL` (Render) must match
the real Vercel URL for CORS to allow requests, and `VITE_API_BASE_URL` (Vercel, set at
**build** time since Vite bakes env vars into the bundle) must point at the real Render
URL.
