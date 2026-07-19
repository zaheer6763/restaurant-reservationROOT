# API Documentation

Base URL: `https://<your-render-url>/api` (local dev: `http://localhost:5000/api`)

## Conventions

**Response envelope** — every response follows this shape:
```json
{
  "success": true,
  "message": "Reservation created successfully",
  "data": {}
}
```
Error responses:
```json
{
  "success": false,
  "message": "Validation failed",
  "errors": [{ "field": "email", "message": "Please provide a valid email address" }]
}
```
Paginated endpoints add a `meta` object: `{ page, limit, total, totalPages, hasNextPage, hasPrevPage }`.

**Authentication** — a JWT is issued as an httpOnly cookie (`token`) on register/login.
Browser clients don't need to do anything else; it's sent automatically. Non-browser
clients (Postman, mobile apps, `curl`) can instead send `Authorization: Bearer <token>`
— the token is also returned in the JSON body on register/login for this purpose.

**Rate limits** — general API: 100 requests / 15 min per IP. Auth endpoints
(register/login): 20 / 15 min. Booking (`POST /reservations`): 15 / 15 min. Exceeding
returns `429` with the standard error envelope.

---

## Auth — `/api/auth`

### `POST /auth/register`
Public. Always creates a `customer` account — any `role` field sent is ignored.

Body: `{ "name": string, "email": string, "password": string (8+ chars, 1+ digit) }`

`201` → `{ data: { user, token } }`
`409` → email already exists
`400` → validation errors

### `POST /auth/login`
Public.

Body: `{ "email": string, "password": string }`

`200` → `{ data: { user, token } }`
`401` → invalid email or password (deliberately generic — doesn't reveal which)

### `GET /auth/me`
Private. Returns the current session's user.

`200` → `{ data: { user } }`
`401` → not authenticated

### `POST /auth/logout`
Private. Clears the session cookie.

`200` → `{ data: null }`

---

## Reservations (customer-facing) — `/api/reservations`

All routes require authentication (any role).

### `POST /reservations`
Books a reservation. **Table and end time are chosen automatically** — you send only
what a human decides.

Body: `{ "reservationDate": "YYYY-MM-DD", "startTime": "HH:mm", "guestCount": number }`

`201` → `{ data: { reservation } }` — `reservation.table` is populated (includes the
auto-assigned table's number/capacity), `reservation.endTime` is `startTime` + 90
minutes.

Rejections:
- `400` — invalid date/time format, past date/time, or a 90-minute window that would
  cross midnight
- `409` — you already have an overlapping reservation ("double booking"), or no table
  is available for that date/time/party size

### `GET /reservations/my`
Your own reservations, most recent first.

`200` → `{ data: { reservations, count } }`

### `DELETE /reservations/:id`
Cancels a reservation (soft delete — sets `status: cancelled`, doesn't remove the
record). Owner or admin only.

`200` → `{ data: { reservation } }`
`403` — not your reservation
`404` — doesn't exist
`409` — already cancelled/completed

---

## Admin — `/api/admin/*`

Every route below requires an authenticated **admin** (`403` for a valid non-admin
session, `401` for no session at all).

### `GET /admin/reservations`
All reservations, across every customer.

Query params: `date` (YYYY-MM-DD), `status` (`pending`\|`confirmed`\|`completed`\|`cancelled`),
`search` (matches customer name/email, or an exact table number), `page`, `limit`
(max 100), `sortBy` (`reservationDate`\|`status`\|`guestCount`\|`createdAt`), `sortOrder`
(`asc`\|`desc`).

`200` → `{ data: { reservations }, meta: {...pagination} }`

### `PATCH /admin/reservations/:id`
Updates status. Only forward transitions are allowed:
`pending → confirmed → completed`, or `pending`/`confirmed` → `cancelled`. `cancelled`
and `completed` are terminal.

Body: `{ "status": "confirmed" | "completed" | "cancelled" }`

`200` → `{ data: { reservation } }`
`409` — not a valid transition from the current status

### `DELETE /admin/reservations/:id`
Cancels any reservation (same semantics as the customer-facing cancel, ownership check
bypassed for admins).

### `GET /admin/reservations/export`
CSV download of every reservation matching the given filters (`date`/`status`/`search`
— same as the list endpoint, but **unpaginated**). Returns `text/csv` with a
`Content-Disposition: attachment` header, not the standard JSON envelope.

`400` — more than 5,000 matching rows (narrow the filters first)

### `GET /admin/tables`
All tables.

### `POST /admin/tables`
Body: `{ "tableNumber": number, "capacity": number (1-50), "status"?: "active"|"inactive" }`

`201` → `{ data: { table } }`
`409` — `tableNumber` already exists

### `PATCH /admin/tables/:id`
Body: any subset of `{ tableNumber, capacity, status }`.

### `DELETE /admin/tables/:id`
`409` if the table has any reservation history at all (active, cancelled, or completed)
— set `status: "inactive"` instead to retire a table while keeping its history.

### `GET /admin/users`
Read-only. Query params: `search` (name/email), `role` (`admin`\|`customer`), `page`,
`limit`.

### `GET /admin/dashboard/stats`
`200` → `{ data: { stats: { todaysReservations, upcomingReservations, cancelledReservations, availableTables, occupiedTables, totalReservations } } }`

See the [BUILD_LOG's "Admin Dashboard" section](./BUILD_LOG.md#admin-dashboard) for exact definitions of each number
(particularly `availableTables`/`occupiedTables`, which are a live snapshot of the
current moment, not the whole day).

### `GET /admin/analytics/overview`
Query params: `days` (1-90, default 7).

`200` → `{ data: { occupancyPercentage, activeTables, occupiedTables, trends: [{date, count}] } }`

---

## Health — `/api/health`

`GET /health` — public. `200` → `{ data: { status, uptimeSeconds, timestamp, database } }`.
Use this for uptime monitors and the Render health check.

---

## Data models (summary)

**User**: `name`, `email` (unique), `role` (`admin`\|`customer`, default `customer`), timestamps. Password never returned.
**Table**: `tableNumber` (unique), `capacity` (1-50), `status` (`active`\|`inactive`, default `active`).
**Reservation**: `customer` (ref User), `table` (ref Table), `reservationDate`, `startTime`/`endTime` (`"HH:mm"`), `guestCount` (1-50), `status` (`pending`\|`confirmed`\|`completed`\|`cancelled`, default `pending`).

Full Mongoose schema definitions: `server/models/`.
