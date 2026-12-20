# DineDash — Member 2 Documentation

**Student:** Shams Mokhtar
**Part:** Member 2 — Reservation Management
**Microservices:** `reservation-service` (port 3006), `table-service` (port 3007)
**Databases:** `reservations_db`, `tables_db` (two separate MongoDB databases)
**Real-time feature:** Long polling (live table availability)
**Frontend:** Next.js App Router with CSR, SSR, SSG and ISR

---

## 1. Overview of my microservices

| Service | Port | Database | Purpose |
| --- | --- | --- | --- |
| `reservation-service` | 3006 | `reservations_db` | Table bookings: who booked, for which restaurant, which date and time, how many people, which table, and whether the booking is `pending`, `confirmed`, `seated` or `cancelled`. It is also the service that decides whether a booking is allowed at all. |
| `table-service` | 3007 | `tables_db` | The physical tables of each restaurant: number, capacity, location (indoor / outdoor / window / rooftop) and whether each one is `free`, `reserved` or `occupied`. This service also runs the **long-polling** endpoint that powers the live availability page. |

Each service is a separate NestJS application with its own `main.ts`, its own
MongoDB database and its own port. No service reads another service's database:
they only talk over HTTP.

### What the Reservation Service does when a booking arrives

1. Asks the **Restaurant Service** (Member 1) whether the restaurant exists.
2. If a pre-order id was sent, asks the **Order Service** (Member 3) whether it
   exists.
3. Refuses a second active booking for the same table, date and time.
4. Creates the reservation with status `pending`.
5. Asks the **Table Service** to hold the table. If the table was taken a
   moment ago, the reservation is deleted again so nothing is left pointing at
   a table we do not own.

Cancelling a reservation releases the table, and the availability page notices
on its own through long polling.

---

## 2. Architecture diagram

```
                         ┌──────────────────────────┐
                         │   Next.js frontend       │
                         │   (CSR/SSR/SSG/ISR)      │
                         └────────────┬─────────────┘
                                      │ HTTP
        ┌─────────────────────────────┼──────────────────────────────┐
        │                             │                              │
┌───────▼───────────┐        ┌────────▼──────────┐         ┌─────────▼─────────┐
│ reservation       │        │ table             │         │ restaurant        │
│ -service   :3006  │        │ -service  :3007   │         │ -service   :3001  │
│ (mine)            │        │ (mine)            │         │ (Member 1)        │
└───────┬───────────┘        └────────┬──────────┘         └───────────────────┘
        │  hold / release             │
        └────────────────────────────►│
        │                             │
 ┌──────▼───────────┐        ┌────────▼──────────┐
 │ reservations_db  │        │ tables_db         │
 └──────────────────┘        └───────────────────┘
        │
        │  restaurant exists?          ┌───────────────────┐
        └─────────────────────────────►│ restaurant-service│  (Member 1)
        │                             └───────────────────┘
        │  optional pre-order?         ┌───────────────────┐
        └─────────────────────────────►│ order-service     │  (Member 3)
                                      └───────────────────┘
```

**Integration arrows that matter in my part**

- `reservation-service` → `restaurant-service`: confirm the restaurant exists
  before a booking is accepted. If that service is unreachable the booking is
  still accepted (so my part can be demonstrated alone), but a restaurant that
  answers "not found" is rejected.
- `reservation-service` → `order-service`: confirm an optional pre-order.
- `reservation-service` → `table-service`: hold the table on booking, release it
  on cancellation or delete.
- `table-service` → frontend: the long-polling endpoint `GET /tables/updates`.

---

## 3. API endpoints

### reservation-service (port 3006)

Every endpoint is guarded: it needs `Authorization: Bearer <token>`.

| Method | Path | Roles | Purpose |
| --- | --- | --- | --- |
| POST | `/reservations` | admin, customer | Create a reservation |
| GET | `/reservations` | admin, customer | List. Filters: `restaurantId`, `status`, `date`, `limit`, `page` |
| GET | `/reservations/:id` | admin, customer | One reservation |
| PATCH | `/reservations/:id/status` | admin, customer | Confirm, seat or cancel |
| DELETE | `/reservations/:id` | admin | Delete |
| GET | `/health` | public | Health check |

**Create request**

```json
POST /reservations
{
  "restaurantId": "6b206f188b47450d5b883443",
  "customerName": "Nour Hassan",
  "customerPhone": "01099887766",
  "partySize": 4,
  "date": "2026-12-24",
  "time": "20:30",
  "tableId": "6b206f1a8b47450d5b883499"
}
```

**Create response (201)**

```json
{
  "_id": "6b207a2c8b47450d5b8834aa",
  "restaurantId": "6b206f188b47450d5b883443",
  "customerName": "Nour Hassan",
  "customerPhone": "01099887766",
  "partySize": 4,
  "date": "2026-12-24",
  "time": "20:30",
  "status": "pending",
  "tableId": "6b206f1a8b47450d5b883499",
  "orderId": null,
  "note": null,
  "createdAt": "2026-12-20T18:31:07.000Z",
  "updatedAt": "2026-12-20T18:31:07.000Z"
}
```

**Cancel a booking**

```json
PATCH /reservations/6b207a2c8b47450d5b8834aa/status
{ "status": "cancelled", "note": "Customer changed plans" }
```

Errors that matter:

- `400` restaurant does not exist / pre-order does not exist.
- `409` that table is already booked for this date and time.

### table-service (port 3007)

| Method | Path | Auth | Purpose |
| --- | --- | --- | --- |
| GET | `/tables` | public | List tables. Filters: `restaurantId`, `status`, `minCapacity`, `limit` |
| GET | `/tables/updates` | public | **Long polling** — held open until a table changes |
| GET | `/tables/:id` | public | One table |
| POST | `/tables` | admin | Create a table |
| PATCH | `/tables/:id` | admin | Update a table |
| POST | `/tables/:id/hold` | admin, customer | Mark the table reserved for a reservation |
| POST | `/tables/:id/release` | admin, customer | Free the table again |
| DELETE | `/tables/:id` | admin | Delete a free table |
| GET | `/health` | public | Health check |

**Create request**

```json
POST /tables
{
  "restaurantId": "6b206f188b47450d5b883443",
  "tableNumber": 4,
  "capacity": 4,
  "location": "window"
}
```

**Long-polling response (a change happened)**

```json
{
  "changed": true,
  "version": 1766252001123,
  "count": 3,
  "tables": [
    { "_id": "…", "tableNumber": 1, "capacity": 4, "location": "indoor", "status": "free", "version": 1766252001123 },
    { "_id": "…", "tableNumber": 2, "capacity": 2, "location": "window", "status": "reserved", "version": 1766252001123 },
    { "_id": "…", "tableNumber": 4, "capacity": 4, "location": "rooftop", "status": "free", "version": 1766252001123 }
  ],
  "waitedMs": 4200
}
```

**Long-polling response (nothing changed before the timeout)**

```json
{ "changed": false, "version": 1766252001123, "count": 0, "tables": [], "waitedMs": 25000 }
```

---

## 4. Database schemas

### `reservations_db.reservations`

| Field | Type | Notes |
| --- | --- | --- |
| `_id` | ObjectId | |
| `restaurantId` | string | indexed |
| `customerName` | string | 2–80 characters |
| `customerPhone` | string | must look like a phone number |
| `partySize` | number | 1–30 |
| `date` | string | `YYYY-MM-DD`, indexed, so it sorts and compares cleanly |
| `time` | string | `HH:mm`, 24-hour |
| `status` | string | `pending` \| `confirmed` \| `seated` \| `cancelled`, indexed |
| `tableId` | string \| null | the table this booking holds |
| `orderId` | string \| null | optional pre-order from Member 3 |
| `note` | string \| null | free text |
| `createdAt` / `updatedAt` | Date | timestamps |

Index: `{ tableId: 1, date: 1, time: 1 }` — one table cannot hold two active
bookings for the same slot.

### `tables_db.tables`

| Field | Type | Notes |
| --- | --- | --- |
| `_id` | ObjectId | |
| `restaurantId` | string | indexed |
| `tableNumber` | number | unique inside one restaurant |
| `capacity` | number | 1–20 seats |
| `location` | string | `indoor` \| `outdoor` \| `window` \| `rooftop` |
| `status` | string | `free` \| `reserved` \| `occupied`, indexed |
| `currentReservationId` | string \| null | set while a booking holds the table |
| `version` | number | bumped on every change; the long-polling endpoint compares it |
| `createdAt` / `updatedAt` | Date | timestamps |

Index: `{ restaurantId: 1, tableNumber: 1 }` unique.

---

## 5. The real-time feature: long polling

`GET /tables/updates?restaurantId=<id>&since=<version>&timeout=25`

1. The browser sends the version it already has (`since`).
2. If the server's current version is newer, it answers immediately.
3. If not, the request is **held open** (up to 25 seconds by default, never more
   than 30) until some table changes.
4. Any write — create, update, hold, release, delete — publishes an event
   through `TableEventsService` (an RxJS `Subject`). Every held request wakes
   up, reads the new state and answers.
5. If the timeout passes with no change, the server answers `changed: false`
   and the browser asks again immediately. That is what makes it *long*
   polling instead of plain polling: the request is not answered until
   something actually happens.

The browser side is `app/tables/page.tsx`. It keeps one request open at a time,
counts how many live updates it has received, and shows the counter so the
demo can prove the page updated itself with no refresh.

To see it: open **Live tables** in one tab and **Book a table** in another, then
book a table. The first tab changes on its own.

---

## 6. The frontend: the four rendering methods

| Page | File | Method | Why |
| --- | --- | --- | --- |
| `/` | `app/page.tsx` | **SSG** | Static home page, generated once at build time and served as HTML. |
| `/availability` | `app/availability/page.tsx` | **ISR** | `export const revalidate = 30` — served from cache and rebuilt in the background every 30 seconds, because table availability changes during the evening. The page prints the time it was rendered, so the rebuild is visible. |
| `/tables/[id]` | `app/tables/[id]/page.tsx` | **SSR** | `export const dynamic = 'force-dynamic'` — rendered on the server for every request, never cached, because a table's status can change at any moment. |
| `/tables` | `app/tables/page.tsx` | **CSR** | `'use client'` — the live page. Everything runs in the browser and it keeps itself up to date with long polling. |
| `/reservations` | `app/reservations/page.tsx` | **CSR** | `'use client'` — the booking form. |

The Next.js build output shows it directly:

```
┌ ○ /                      static (SSG)
├ ○ /availability          static + revalidate 30 (ISR)
├ ○ /reservations          client-side (CSR)
├ ○ /tables                client-side (CSR)
└ ƒ /tables/[id]           dynamic (SSR)
```

---

## 7. The NestJS building blocks

| Block | Where |
| --- | --- |
| **Controller** | `TablesController`, `ReservationsController`, `HealthController` |
| **Service** | `TablesService`, `TableEventsService`, `ReservationsService` |
| **Module** | `AppModule`, `TablesModule`, `ReservationsModule` |
| **Pipes** | `ParseObjectIdPipe` (custom, rejects a bad ObjectId with `400`), plus the global `ValidationPipe` in `main.ts` |
| **Interceptor** | `LoggingInterceptor` — logs method, URL and duration of every request |
| **DTO** | `CreateTableDto`, `UpdateTableDto`, `QueryTablesDto`, `UpdatesQueryDto`, `HoldTableDto`, `CreateReservationDto`, `QueryReservationsDto`, `UpdateReservationStatusDto` |
| **Guard** | `JwtAuthGuard` (verifies the JWT with `JWT_SECRET`), `RolesGuard` + `@Roles('admin')` |

The DTOs are the reason a bad request never reaches the database: the global
`ValidationPipe` runs `class-validator` on every body and query, rejects unknown
fields (`forbidNonWhitelisted`), and converts query strings to numbers.

---

## 8. How to run

Requirements: Node.js 18+ and MongoDB on `localhost:27017`.

```bash
# table service
cd services/table-service
cp .env.example .env
npm install
npm run start:dev          # http://localhost:3007

# reservation service
cd services/reservation-service
cp .env.example .env
npm install
npm run start:dev          # http://localhost:3006

# frontend
cd frontend
cp .env.example .env.local
npm install
npm run dev                # http://localhost:3000
```

All services must share the same `JWT_SECRET`, which is what makes the shared
Authentication Service work.

### Tokens

```bash
cd services/table-service
node scripts/make-token.js admin      # admin token: create tables, book, cancel
node scripts/make-token.js            # customer token: book only
```

Paste the token into the **Access token** box on the *Book a table* page.

The Reservation Service needs its own long-lived admin token to hold tables:

```bash
cd services/reservation-service
node scripts/make-service-token.js    # prints the token
# put it in .env as SERVICE_TOKEN=...
```

### Demo data

```bash
# three tables in one restaurant
curl -X POST http://localhost:3007/tables \
  -H "authorization: Bearer <admin token>" \
  -H "content-type: application/json" \
  -d '{"restaurantId":"<restaurant id>","tableNumber":1,"capacity":4,"location":"indoor"}'
```

### Screenshots to attach

1. `GET /health` of both services (`:3006/health`, `:3007/health`).
2. `POST /reservations` returning `201`.
3. The **Live tables** page before and after a booking, with the live-update
   counter going up.
4. The **Availability** page showing its "rendered at" timestamp (proof of ISR:
   refresh after 30 seconds and the timestamp moves).
5. A table's **SSR** page (`/tables/<id>`) refreshed twice.
6. The terminal log lines from `LoggingInterceptor`.

---

## 9. Deployment

Each service is a normal NestJS app: `npm run build` then `node dist/main.js`,
with `PORT`, `MONGODB_URI`, `JWT_SECRET` and the service URLs set as environment
variables. The frontend is a normal Next.js app: `npm run build` then
`npm run start`, with `RESERVATION_API`, `TABLE_API`, `NEXT_PUBLIC_RESERVATION_API`
and `NEXT_PUBLIC_TABLE_API` pointing at the deployed services.
