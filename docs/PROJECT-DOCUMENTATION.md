# DineDash: Project Documentation (CS425 Service-Oriented Computing)

Restaurant ordering, delivery and reservation platform built from 10 NestJS microservices (each with its own MongoDB
database), a shared API Gateway, a shared Authentication Service and one Next.js frontend.

> Everything in this document was checked against the source code and a local run (see `TEST-REPORT.md`).
> Items marked **TODO** need information that only you have (your name and student ID). The deployment URLs are in section 7.
> Screenshots are in `docs/screenshots/` (taken from the running app).

## 0. System overview

```mermaid
flowchart TB
  FE[Next.js Frontend :3000] --> GW[API Gateway :4000 /api]
  GW --> AUTH[Auth Service :4012]
  GW --> R[Restaurant :3001] --> RDB[(RestaurantsDB)]
  GW --> M[Menu :3002] --> MDB[(MenuDB)]
  GW --> C[Cart :3003] --> CDB[(CartDB)]
  GW --> O[Order :3004] --> ODB[(OrdersDB)]
  GW --> RS[Reservation :3006] --> RSDB[(reservations_db)]
  GW --> T[Table :3007] --> TDB[(tables_db)]
  GW --> D[Delivery :3008] --> DDB[(DeliveriesDB)]
  GW --> DR[Driver :3009] --> DRDB[(DriversDB)]
  GW --> RV[Review :3010] --> RVDB[(ReviewsDB)]
  GW --> P[Promotion :3011] --> PDB[(PromotionsDB)]
  M -->|verify restaurant| R
  C -->|menu item + price| M
  O -->|menu lookup| M
  O -->|coupon validate| P
  O -->|create delivery| D
  D -->|assign / release driver| DR
  D -->|delivery status callback| O
  O -->|signed webhook order.completed| RV
  O -->|signed webhooks| P
  RS -->|restaurant check| R
  RS -->|hold / release table| T
```

| Member | Services | Databases | Real-time method |
|---|---|---|---|
| 1 | restaurant-service, menu-service | RestaurantsDB, MenuDB | HTTP short polling |
| 2 | reservation-service, table-service | reservations_db, tables_db | Long polling |
| 3 | order-service, cart-service | OrdersDB, CartDB | WebSockets (Socket.IO) |
| 4 | delivery-service, driver-service | DeliveriesDB, DriversDB | Server-Sent Events (SSE) |
| 5 | review-service, promotion-service | ReviewsDB, PromotionsDB | Webhooks (HMAC-signed) |
| Shared | api-gateway, auth-service, frontend | AuthDB | n/a |

All requests go through the gateway at `/api/...`. Services answer with `{ success, data, timestamp }` in Members 1 and 5;
other services return the object directly. Authentication is `Authorization: Bearer <JWT>` (roles: `customer`, `admin`,
`driver`, `service`).

Shared service: **auth-service**: `POST /auth/register`, `POST /auth/login`, `POST /auth/service-token` (needs `x-service-key`),
`GET /auth/health`. Login response: `{ "accessToken": "...", "user": { "id", "name", "email", "role" } }`.

---

## Member 1: Restaurant Management

### 1.1 Microservices
- **restaurant-service**: CRUD for restaurants (public read, admin write).
- **menu-service**: dishes, prices, categories; verifies the restaurant exists before creating an item.

### 1.2 Architecture
Frontend -> Gateway -> Restaurant / Menu. Menu -> Restaurant (HTTP) for validation. Used by Member 3 (Cart/Order read menu
items and prices) and Member 2 (Reservation reads restaurant data). See diagram in section 0.

### 1.3 Endpoints
| Service | Method | Path | Purpose |
|---|---|---|---|
| Restaurant | GET | `/restaurants?since=&cuisine=` | List; `since` returns only changes (polling) |
| Restaurant | GET | `/restaurants/:id` | One restaurant (400 bad id, 404 missing) |
| Restaurant | POST / PATCH / DELETE | `/restaurants[/:id]` | Admin only |
| Menu | GET | `/restaurants/:restaurantId/menu?since=&category=` | Menu of a restaurant |
| Menu | GET | `/menu-items/:id`, `/menu-items/bulk?ids=a,b` | One / many items (used by Cart and Order) |
| Menu | POST / PATCH / DELETE | `/menu-items[/:id]` | Admin only |

Example: `POST /api/menu-items` with `{"restaurantId":"6b28...","name":"Burger","category":"Mains","price":100}` returns
`{"success":true,"data":{"_id":"6b28...","name":"Burger","price":100,"isAvailable":true,...}}`.

### 1.4 Schemas
- **restaurants**: name, cuisine, address, phone?, imageUrl?, openingHours (default `09:00-23:00`), isOpen (default true), timestamps.
- **menuitems**: restaurantId (indexed), name, description?, price (>= 0), category, imageUrl?, isAvailable (default true), timestamps.

### 1.5 Real-time: HTTP short polling
The browser asks every 5 s with `?since=<newest updatedAt>`; the server returns only changed records, and every 6th request
is a full refresh so deletions disappear. Chosen because restaurant data changes rarely and plain HTTP is simplest.
Flow: client timer -> `GET /restaurants?since=` -> merge changes. Code: `frontend/lib/usePolling.ts`.
Test: open `/live`, close a restaurant as admin, it updates within about 5 s (`docs/screenshots/10-live-restaurants-short-polling.jpg`).

### 1.6 Next.js pages
| Page | Method | Reason |
|---|---|---|
| `/about` | SSG | static content |
| `/restaurants` | ISR 30 s | list changes rarely |
| `/restaurants/[id]` | SSR | always-fresh open/closed status and menu |
| `/live`, `/admin` | CSR | browser-side polling and admin actions |

### 1.7 NestJS building blocks (`services/restaurant-service/src`, `services/menu-service/src`)
Module `restaurants/restaurants.module.ts`, `menu/menu.module.ts`; Controller `*.controller.ts`; Service `*.service.ts`;
DTO `restaurants/dto/*.dto.ts`, `menu/dto/*.dto.ts`; Pipes `common/parse-object-id.pipe.ts` and global `ValidationPipe`
(`main.ts`); Guards `common/jwt-auth.guard.ts`, `common/roles.guard.ts` (+ `roles.decorator.ts`); Interceptor
`common/transform.interceptor.ts`.

### 1.8 Integration
Menu -> Restaurant (existence check); Cart and Order -> Menu (items and prices); Reservation -> Restaurant.

### 1.9 Deployment
Platform: Render (Docker), inside the dinedash-core container: https://dinedash-pwz4.onrender.com/api/restaurants. Env names: restaurant `PORT, MONGO_URI, JWT_SECRET`; menu `PORT, MONGO_URI,
JWT_SECRET, RESTAURANT_SERVICE_URL`.

### 1.10 Run and test
See section 6. Screenshots: `02-restaurants-ISR.jpg`, `03-restaurant-SSR.jpg`, `10-live-restaurants-short-polling.jpg`.

---

## Member 2: Reservation Management

### 2.1 Microservices
- **reservation-service**: create, list, update status and cancel reservations.
- **table-service**: tables per restaurant, availability, hold/release, long-poll updates.

### 2.2 Architecture
Gateway -> Reservation -> Table (hold/release) and Restaurant (check). Uses a service JWT (`SERVICE_TOKEN`, from
`POST /auth/service-token`) for service-to-service calls.

### 2.3 Endpoints
| Service | Method | Path | Purpose |
|---|---|---|---|
| Reservation | POST | `/reservations` | Create (admin or customer; holds the table) |
| Reservation | GET | `/reservations`, `/reservations/:id` | List / one |
| Reservation | PATCH | `/reservations/:id/status` | Change status |
| Reservation | DELETE | `/reservations/:id` | Delete/cancel (admin only; releases the table) |
| Table | GET | `/tables?restaurantId=`, `/tables/:id` | List / one |
| Table | GET | `/tables/updates?restaurantId=&version=` | **Long poll** |
| Table | POST / PATCH / DELETE | `/tables[/:id]` | Manage tables (admin) |
| Table | POST | `/tables/:id/hold`, `/tables/:id/release` | Service-to-service |

Example: `POST /api/reservations` `{"restaurantId":"...","customerName":"Test User","customerPhone":"0111...","partySize":2,"date":"2027-01-10","time":"19:00","tableId":"..."}`
returns the reservation with `status":"pending"`, and the table becomes `reserved` (verified).

### 2.4 Schemas
- **reservations**: restaurantId, customerName, customerPhone, partySize, date, time, status, tableId, orderId?, note?, timestamps.
- **tables**: restaurantId, tableNumber, capacity, location, status (`free`/`reserved`), currentReservationId, version, timestamps.

### 2.5 Real-time: long polling
`GET /tables/updates` stays open until the table list changes (or a timeout) and then answers
`{ changed, version, count, tables, waitedMs }`; the client immediately sends the next request with the new `version`.
Chosen because availability changes are occasional and must appear quickly without constant requests.
Test: open `/tables`, pick a restaurant, make a reservation in another tab, the list changes on its own.

### 2.6 Next.js pages
| Page | Method | Reason |
|---|---|---|
| `/how-reservations-work` | SSG | static explanation |
| `/availability` | ISR 30 s | overview that tolerates slight delay |
| `/tables/[id]` | SSR | fresh single-table state |
| `/reservations`, `/tables` | CSR | forms and long polling in the browser |

### 2.7 NestJS building blocks
`reservations/reservations.module.ts`, `reservations.controller.ts`, `reservations.service.ts`, DTOs in
`reservations/dto/`, pipe `reservations/pipes/parse-object-id.pipe.ts`, guards `reservations/guards/jwt-auth.guard.ts` and
`roles.guard.ts`, interceptor `reservations/interceptors/logging.interceptor.ts`. Table service: same layout under
`tables/` plus `tables/table-events.service.ts` (event hub for long polling).

### 2.8 Integration
Reservation -> Restaurant (check), Reservation -> Table (hold/release), Reservation -> Order (optional `orderId`).

### 2.9 Deployment
Render (Docker), dinedash-booking container: https://dinedash-booking.onrender.com. Env: reservation `PORT, MONGODB_URI, JWT_SECRET, RESTAURANT_SERVICE_URL,
TABLE_SERVICE_URL, ORDER_SERVICE_URL, SERVICE_TOKEN`; table `PORT, MONGODB_URI, JWT_SECRET`.

### 2.10 Run and test
Screenshots: `08-reserve-form.jpg`, `12-tables-long-polling.jpg`.

---

## Member 3: Food Ordering

### 3.1 Microservices
- **cart-service**: per-user cart, price calculation, single source of item prices (from Menu).
- **order-service**: creates orders from the cart items, applies coupons, creates deliveries, tracks status, pushes live updates.

### 3.2 Architecture
Gateway -> Cart / Order. Cart -> Menu (item and price). Order -> Menu, Promotion (coupon), Delivery (create), and receives
delivery status callbacks. Socket.IO is proxied through the gateway (`/socket.io`).

### 3.3 Endpoints
| Service | Method | Path | Purpose |
|---|---|---|---|
| Cart | GET | `/cart/:userId` | Cart (owner or admin only, else 403) |
| Cart | POST | `/cart/:userId/items` | `{menuItemId, quantity}` |
| Cart | PATCH / DELETE | `/cart/:userId/items/:menuItemId` | Change quantity / remove |
| Cart | DELETE | `/cart/:userId` | Clear |
| Order | POST | `/orders` | Create (user id comes from the JWT) |
| Order | GET | `/orders/user/:userId`, `/orders/:orderId` | Own orders only |
| Order | PATCH | `/orders/:orderId/status` | Admin only |
| Order | PATCH | `/orders/:orderId/cancel` | Owner (pending/confirmed) or admin |
| Order | PATCH | `/orders/:orderId/delivery-status` | Delivery service callback (service key) |

Example order: `POST /api/orders` `{"items":[{"menuItemId":"...","quantity":2}],"deliveryAddress":"5 Test St","couponCode":"SAVE10"}`
returns `subtotal`, `discountAmount`, `totalPrice`, `status:"pending"` (verified: 100 - 10 = 90).
Status lifecycle: pending, confirmed (creates the delivery), preparing, ready, completed (set automatically when the
delivery is delivered), cancelled.

### 3.4 Schemas
- **carts**: userId, items[{menuItemId, restaurantId, name, quantity, unitPrice, totalPrice}], totalPrice.
- **orders**: userId, restaurantId, items[{menuItemId, name, quantity, unitPrice}], subtotal, discountAmount, couponCode?,
  totalPrice, deliveryFee, status, deliveryAddress, customerName?, customerPhone?, deliveryId?, deliveryStatus?, driverId?, timestamps.

### 3.5 Real-time: WebSockets (Socket.IO)
`order-service/src/order/order.gateway.ts` emits an update to the order's room on every status change. The tracking page
subscribes and updates without reload. Chosen because the customer needs instant two-way push of order progress.
Flow: admin changes status -> `OrderService` -> `OrderGateway.sendOrderUpdate` -> browser. Test: open
`/order-tracking/<id>` and change the status as admin; the page moves from Pending to Preparing
(`06-order-tracking-pending.jpg`, `07-order-tracking-websocket-preparing.jpg`).

### 3.6 Next.js pages
| Page | Method | Reason |
|---|---|---|
| `/how-ordering-works` | SSG | static |
| `/order-now` | ISR 60 s | restaurants with their menus, tolerates a small delay |
| `/receipt/[id]` | SSR | per-order fresh receipt |
| `/cart`, `/orders`, `/order-tracking/[id]` | CSR | user-specific and live |

### 3.7 NestJS building blocks
`order/order.module.ts`, `order.controller.ts`, `order.service.ts`, `order.gateway.ts`, DTOs `order/dto/`; pipe
`common/parse-object-id.pipe.ts` plus global `ValidationPipe`; guards `common/jwt-auth.guard.ts`,
`common/service-key.guard.ts`; interceptor `common/logging.interceptor.ts`. Cart: `cart/cart.module.ts`, `cart.controller.ts`,
`cart.service.ts`, `cart/dto/*.dto.ts`, `common/jwt-auth.guard.ts`, `common/logging.interceptor.ts`. Unit tests:
`order.service.spec.ts`, `order.controller.spec.ts`, `cart.service.spec.ts`, `cart.controller.spec.ts` (run `npm test`).

### 3.8 Integration
Menu (items/prices), Promotion (coupon validation), Delivery (create + status callback), Review/Promotion (webhooks).

### 3.9 Deployment
Render (Docker), dinedash-orders container: https://dinedash-orders.onrender.com. Env: order `PORT, MONGO_URI, JWT_SECRET, SERVICE_API_KEY, WEBHOOK_SECRET, MENU_SERVICE_URL,
PROMOTION_SERVICE_URL, DELIVERY_SERVICE_URL, REVIEW_SERVICE_WEBHOOK_URL, PROMOTION_SERVICE_WEBHOOK_URL`; cart `PORT,
MONGO_URI, JWT_SECRET, MENU_SERVICE_URL`.

### 3.10 Run and test
Screenshots: `04-cart.jpg`, `05-checkout-coupon.jpg`, `11-orders-history.jpg`.

---

## Member 4: Delivery Management

### 4.1 Microservices
- **delivery-service**: one delivery per order, status machine, SSE stream.
- **driver-service**: drivers and availability; assign and release.

### 4.2 Architecture
Order -> Delivery (create); Delivery -> Driver (assign/release) and -> Order (status callback with service key).

### 4.3 Endpoints
| Service | Method | Path | Purpose |
|---|---|---|---|
| Delivery | POST | `/deliveries` | Create (admin/service) |
| Delivery | GET | `/deliveries`, `/deliveries/:id`, `/deliveries/order/:orderId` | List / one / by order |
| Delivery | PATCH | `/deliveries/:id/assign-driver` | `{driverId}` (admin) |
| Delivery | PATCH | `/deliveries/:id/status` | `{status}` (admin/driver) |
| Delivery | PATCH | `/deliveries/:id/cancel` | cancel |
| Delivery | GET (SSE) | `/deliveries/:id/events` | live stream |
| Driver | POST | `/drivers` | Create (admin) |
| Driver | GET | `/drivers`, `/drivers/available`, `/drivers/:id` | Read |
| Driver | PATCH | `/drivers/:id`, `/drivers/:id/availability`, `/drivers/:id/assign`, `/drivers/:id/release` | Update / assign / release |

Allowed transitions: pending -> assigned -> picked_up -> on_the_way -> delivered (or cancelled); invalid ones return 409
(verified).

### 4.4 Schemas
- **deliveries**: orderId, customerId, customerName, customerPhone, deliveryAddress, driverId?, status, deliveryFee,
  estimatedDeliveryTime?, assignedAt?, pickedUpAt?, deliveredAt?, notes, driverReleasePending, timestamps.
- **drivers**: name, phone, vehicleType, vehicleNumber, isAvailable, currentDeliveryId?, lastReleasedDeliveryId?, timestamps.

### 4.5 Real-time: Server-Sent Events
`GET /deliveries/:id/events` sends a `delivery.snapshot` first and then an event on every change
(`deliveries/delivery-events.service.ts`). Chosen because tracking is one-way server-to-client and SSE reconnects
automatically. Test: open `/track`, paste the delivery id, change the status with `PATCH /deliveries/:id/status`
(`09-track-delivery-SSE.jpg`). SSE passes through the gateway (verified with `curl -N`).

### 4.6 Next.js pages
| Page | Method | Reason |
|---|---|---|
| `/how-delivery-works` | SSG | static |
| `/drivers` | ISR 60 s | directory tolerates delay (`13-drivers-ISR.jpg`) |
| `/deliveries` | SSR | always-fresh list |
| `/track` | CSR | EventSource in the browser |

### 4.7 NestJS building blocks
`deliveries/deliveries.module.ts`, `deliveries.controller.ts`, `deliveries.service.ts`, DTOs `deliveries/dto/`; guards
`common/guards/roles.guard.ts` (+ `roles.decorator.ts`); pipe `common/pipes/parse-object-id.pipe.ts`; interceptor
`common/interceptors/logging.interceptor.ts`; HTTP clients `drivers-client/`, `orders-client/`. Driver service mirrors this
under `drivers/` and `common/`.

### 4.8 Integration
Order (create + callback), Driver (assign/release). Delivered deliveries complete the order automatically.

### 4.9 Deployment
Render (Docker), SSE needs a persistent host (not Vercel serverless); dinedash-delivery container: https://dinedash-delivery.onrender.com. Env: delivery `PORT, MONGODB_URI,
JWT_SECRET, SERVICE_API_KEY, DRIVER_SERVICE_URL, ORDER_SERVICE_URL`; driver `PORT, MONGODB_URI, JWT_SECRET`.

### 4.10 Run and test
Screenshot: `09-track-delivery-SSE.jpg`.

---

## Member 5: Reviews and Promotions

### 5.1 Microservices
- **review-service**: reviews, verified-purchase eligibility, moderation, rating summaries.
- **promotion-service**: coupons, promotions, redemptions.

### 5.2 Architecture
Order service sends HMAC-signed webhooks (`order.created`, `order.completed`, `order.cancelled`) to Review and Promotion.
Order -> Promotion (coupon validate). See section 0.

### 5.3 Endpoints
| Service | Method | Path | Purpose |
|---|---|---|---|
| Review | POST | `/reviews` | Create (needs completed order for verified purchase) |
| Review | GET | `/reviews`, `/reviews/me`, `/reviews/eligible/me`, `/reviews/:id` | Read |
| Review | GET | `/reviews/restaurant/:restaurantId/summary` | `{average,count,distribution}` |
| Review | PATCH / DELETE | `/reviews/:id` | Owner |
| Review | PATCH | `/admin/reviews/:id/status` | Moderation |
| Review | POST | `/webhooks/orders`, `/webhooks/deliveries` | Signed inbound events (gateway prefix `/api/review/webhooks/*`) |
| Promotion | POST / GET / PATCH / DELETE | `/coupons[/:id]` | Admin |
| Promotion | POST | `/coupons/validate` | Validate a code for a subtotal |
| Promotion | GET | `/coupons/available`, `/promotions` | Public/user lists |
| Promotion | GET | `/admin/redemptions`, `/admin/webhooks` | Admin audit |
| Promotion | POST | `/webhooks/orders`, `/webhooks/deliveries` | Signed inbound events (gateway prefix `/api/promotion/webhooks/*`) |

Example coupon: `POST /api/coupons` `{"code":"SAVE10","type":"percentage","value":10,"startsAt":"2026-01-01T00:00:00.000Z","expiresAt":"2027-12-31T00:00:00.000Z"}`.

### 5.4 Schemas
- **reviews**: userId, userName, restaurantId, orderId?, rating (1-5), title?, comment?, isVerifiedPurchase, status, timestamps.
  Also `eligiblereviews` (orders that may be reviewed) and `webhookevents` / `webhookdeliveries`.
- **coupons**: code, description, type (`percentage`/`fixed`), value, minOrderAmount, maxDiscountAmount, restaurantId?,
  startsAt, expiresAt, usageLimit, perUserLimit, usedCount, isActive, createdBy. Also `promotions`, `redemptions`, `webhookevents`.

### 5.5 Real-time: webhooks
The Order service signs the JSON body with `WEBHOOK_SECRET` (HMAC-SHA256) and POSTs it with `X-DineDash-Signature`;
`common/guards/webhook-signature.guard.ts` verifies it and `webhooks.service.ts` acts: `order.completed` makes the order
reviewable, `order.created` records a coupon redemption, `order.cancelled` rolls it back. Chosen because these services
react to events from others without polling. Test: complete an order (deliver it), then `POST /api/reviews` succeeds with
`isVerifiedPurchase:true` (verified). Admin audit: `GET /api/review/webhooks/...` / `admin/webhooks`.

### 5.6 Next.js pages
| Page | Method | Reason |
|---|---|---|
| `/promotions` | SSG | static offers page |
| `/restaurants/[id]/reviews` | ISR 60 s | reviews tolerate delay (`14-reviews-ISR.jpg`) |
| `/coupons` | SSR | fresh per request (needs login) |
| `/reviews/new`, `/reviews/me`, `/admin/engagement` | CSR | forms and user data |

### 5.7 NestJS building blocks
Modules `reviews/reviews.module.ts`, `coupons/coupons.module.ts`, `promotions/promotions.module.ts`,
`webhooks/webhooks.module.ts`; controllers and services alongside; DTOs `reviews/dto/`, `coupons/dto/`; pipes
`common/pipes/parse-object-id.pipe.ts`, `parse-pagination.pipe.ts`, `uppercase-code.pipe.ts`; guards
`common/guards/jwt-auth.guard.ts`, `roles.guard.ts`, `webhook-signature.guard.ts`; interceptors
`common/interceptors/logging.interceptor.ts`, `response-transform.interceptor.ts`.

### 5.8 Integration
Receives events from Order (and Delivery); Promotion is called by Order for coupon validation.

### 5.9 Deployment
Render (Docker): review runs in dinedash-booking, promotion in dinedash-orders. Env: `PORT, MONGODB_URI, JWT_SECRET, WEBHOOK_SECRET, CORS_ORIGINS` (+ review:
`ORDER_SERVICE_URL`).

### 5.10 Run and test
Screenshots: `14-reviews-ISR.jpg`, `15-promotions.jpg`.

---

## 6. Run and test locally
1. Copy every `.env.example` to `.env` (`setup-env.ps1`). Use the same `JWT_SECRET` everywhere, the same `SERVICE_API_KEY`
   in auth/order/delivery and the same `WEBHOOK_SECRET` in order/review/promotion. Set `ADMIN_EMAIL`/`ADMIN_PASSWORD` in
   `auth-service/.env` to seed the first admin.
2. Start MongoDB (`docker compose up -d`, or Atlas) and set `MONGO_URI` / `MONGODB_URI` with a different database per service.
3. `install-all.bat`, then `npm run build` in each NestJS service and the frontend. Start with `start-all.bat`, or `npm run
   start:prod` in each service (menu/restaurant use `node dist/main.js`), `npm start` in `api-gateway` and `frontend`.
4. Create the service token (README section 3) and set `SERVICE_TOKEN` in reservation-service.
5. Open `http://localhost:3000`. Unit tests: `npm test` inside `services/order-service` and `services/cart-service`.

Smoke test order: register -> admin creates restaurant + menu item -> add to cart -> order (with `SAVE10`) -> admin
confirms -> assign driver -> picked_up/on_the_way/delivered -> order becomes `completed` -> review.

## 7. Deployment
Hosted on Render (free tier, Docker) with MongoDB Atlas. To fit the free tier without a payment card, the 11 backend
services are packaged into **four containers** built from one root `Dockerfile`; each container's role is chosen by
environment variables (see `deploy/README.md`). Every service still has its **own MongoDB database** and its own port;
services in different containers talk to each other over public HTTPS URLs, and inside a container over `127.0.0.1`.
The frontend is its own container (`frontend/Dockerfile`, root directory `frontend`).

| Container | Services inside | Public URL |
|---|---|---|
| Frontend (Next.js) | CSR / SSR / SSG / ISR pages | https://dinedash-frontend-1vt0.onrender.com |
| dinedash-core | **API Gateway**, Auth, Restaurant (M1), Menu (M1) | https://dinedash-pwz4.onrender.com |
| dinedash-orders | Cart (M3), Order (M3), Promotion (M5) | https://dinedash-orders.onrender.com |
| dinedash-booking | Reservation (M2), Table (M2), Review (M5) | https://dinedash-booking.onrender.com |
| dinedash-delivery | Delivery (M4), Driver (M4) | https://dinedash-delivery.onrender.com |

All browser traffic goes through the gateway (`https://dinedash-pwz4.onrender.com/api/...`); WebSocket (`/socket.io`) and
SSE (`/api/deliveries/:id/events`) also pass through it. Databases (Atlas): AuthDB, RestaurantsDB, MenuDB, CartDB, OrdersDB,
reservations_db, tables_db, DeliveriesDB, DriversDB, ReviewsDB, PromotionsDB.

Environment (names only; values are set in the Render dashboard, never committed): `SERVICES`, `ROUTES`, `GATEWAY`,
shared `JWT_SECRET`, `SERVICE_API_KEY`, `WEBHOOK_SECRET`, per-service `<PREFIX>__MONGO_URI` / `<PREFIX>__MONGODB_URI`, the
`*_SERVICE_URL` addresses, and `RESERVATION__SERVICE_TOKEN` (create it with `POST /api/auth/service-token` and header
`x-service-key`). The frontend uses `NEXT_PUBLIC_API_URL`, `NEXT_PUBLIC_API_ORIGIN`, `API_URL`.
Atlas Network Access must allow `0.0.0.0/0` for the hosted containers.

Free Render instances sleep after about 15 idle minutes and wake in roughly a minute: **open every URL before the discussion**.
(`render.yaml` is kept as an alternative that defines 13 separate services on a paid or card-verified account.)

### Verified online (2026-12-21)
Registration and login; admin login; restaurants/menu; cart; order creation; admin confirmation creating a delivery in another
container; driver assignment and `picked_up -> on_the_way -> delivered`; order auto-completes; review accepted via the signed
webhook; table reservation (service token); SSE stream, Socket.IO handshake over polling and WebSocket; all 10 checked frontend
pages return HTTP 200.

### Admin screens
`/admin` creates, edits, opens/closes and deletes restaurants and menu items. `/admin/operations` lets an admin confirm or cancel orders (`GET /api/orders` is admin-only), assign drivers and move deliveries to delivered, change reservation status, and add or delete tables. `/admin/engagement` moderates reviews and manages coupons. Tested in the browser on the local stack: order confirmed -> delivery created -> driver assigned -> delivered -> order completed.

## 8. Known limitations
- The driver-side UI (a driver changing their own delivery status) was not exercised in the browser; admins run deliveries from `/admin/operations`.
- Free-tier containers sleep when idle (first request after sleep takes about a minute).
- The service token for Reservation is created once per environment.
