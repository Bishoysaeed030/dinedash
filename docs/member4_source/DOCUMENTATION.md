# Member 4 – Delivery Management (DineDash)

Student: Member 4 | Services: Delivery Service, Driver Service | Real-time: **SSE**

## 1. Overview of the microservices

| Service | Purpose | Port | Database |
|---|---|---|---|
| Delivery Service | Creates deliveries for orders, assigns drivers, moves the delivery through its life cycle, cancels deliveries, streams live updates (SSE) and notifies the Order Service. | 3001 | `DeliveriesDB` (MongoDB) |
| Driver Service | Stores drivers, their availability and the delivery they are currently serving. Guarantees a driver can only hold one delivery. | 3002 | `DriversDB` (MongoDB) |

Delivery status flow: `pending -> assigned -> picked_up -> on_the_way -> delivered`. A delivery can be `cancelled` only while `pending` or `assigned`.

## 2. Architecture

```mermaid
flowchart LR
  FE[Next.js Frontend] --> GW[API Gateway]
  GW --> AUTH[Auth Service]
  GW --> DEL[Delivery Service :3008]
  GW --> DRV[Driver Service :3009]
  FE -. SSE EventSource .-> DEL
  DEL --> DDB[(DeliveriesDB)]
  DRV --> RDB[(DriversDB)]
  DEL -- assign / release --> DRV
  ORD[Order Service - Member 3] -- POST /deliveries --> DEL
  DEL -- PATCH /orders/:id/delivery-status --> ORD
```

## 3. API endpoints

Auth column: `public`, or the JWT roles accepted (JWT issued by the team Auth Service). Service-to-service calls use a JWT with role `service`.

### Delivery Service

| Method | Path | Purpose | Auth |
|---|---|---|---|
| GET | /health | Health check | public |
| POST | /deliveries | Create a delivery for an order | admin, service |
| GET | /deliveries | List all deliveries | admin |
| GET | /deliveries/:id | Get one delivery | public |
| GET | /deliveries/order/:orderId | Get delivery by order ID | public |
| PATCH | /deliveries/:id/assign-driver | Assign a driver | admin |
| PATCH | /deliveries/:id/status | Move to the next status | admin, driver |
| PATCH | /deliveries/:id/cancel | Cancel (pending/assigned only) | admin, service, customer |
| GET (SSE) | /deliveries/:id/events | Live updates stream | public |

Examples:

```http
POST /deliveries
{ "orderId": "ORD-1001", "customerId": "c1", "customerName": "Ali", "customerPhone": "01000000000",
  "deliveryAddress": "12 Pyramids St, Giza", "deliveryFee": 20 }
-> 201 { "_id": "6b27...", "orderId": "ORD-1001", "status": "pending", "driverId": null, ... }

PATCH /deliveries/6b27.../assign-driver
{ "driverId": "6b27...a1" }
-> 200 { "status": "assigned", "driverId": "6b27...a1", "assignedAt": "..." }

PATCH /deliveries/6b27.../status
{ "status": "picked_up", "notes": "Collected" }
-> 200 { "status": "picked_up", "pickedUpAt": "..." }
```

Errors: 400 invalid ID or body, 401/403 auth, 404 not found, 409 invalid transition or driver busy, 503 Driver Service unreachable.

### Driver Service

| Method | Path | Purpose | Auth |
|---|---|---|---|
| GET | /health | Health check | public |
| POST | /drivers | Create a driver | admin |
| GET | /drivers | List drivers | public |
| GET | /drivers/available | List available drivers | public |
| GET | /drivers/:id | Get a driver | public |
| PATCH | /drivers/:id | Update driver info | admin |
| PATCH | /drivers/:id/availability | Set availability | admin, driver |
| PATCH | /drivers/:id/assign | Assign a delivery (called by Delivery Service) | admin, service |
| PATCH | /drivers/:id/release | Release the driver (called by Delivery Service) | admin, service |

```http
POST /drivers
{ "name": "Omar", "phone": "01011111111", "vehicleType": "motorbike", "vehicleNumber": "ABC 123" }
-> 201 { "_id": "6b27...a1", "isAvailable": true, "currentDeliveryId": null, ... }

PATCH /drivers/6b27...a1/assign
{ "deliveryId": "6b27..." }
-> 200 { "isAvailable": false, "currentDeliveryId": "6b27..." }
```

## 4. Database schemas

**DeliveriesDB.deliveries**: `orderId` (string, unique), `customerId`, `customerName`, `customerPhone`, `deliveryAddress` (strings), `driverId` (string|null), `status` (enum pending/assigned/picked_up/on_the_way/delivered/cancelled), `deliveryFee` (number >= 0), `estimatedDeliveryTime`, `assignedAt`, `pickedUpAt`, `deliveredAt` (dates|null), `notes` (string), `driverReleasePending` (boolean, marks an unfinished driver release so it can be retried), `createdAt`, `updatedAt`.

**DriversDB.drivers**: `name`, `phone` (unique), `vehicleType`, `vehicleNumber` (strings), `isAvailable` (boolean), `currentDeliveryId` (string|null), `lastReleasedDeliveryId` (string|null, makes release idempotent), `createdAt`, `updatedAt`.

## 5. Real-time feature: Server-Sent Events (SSE)

- **Method:** SSE on `GET /deliveries/:id/events`.
- **Why:** delivery tracking is one-way (server to client), SSE is simple over plain HTTP, reconnects automatically in browsers and needs no extra library. WebSockets would be more than needed.
- **Event flow:**
  1. The client opens `EventSource` to `/deliveries/:id/events`.
  2. The server sends a `delivery.snapshot` event with the current state immediately.
  3. Each create / assign / status change / cancel calls `DeliveryEventsService.publish()` (an RxJS `Subject`), which pushes a `delivery.updated` event to every client subscribed to that delivery.
- **How to test:**
  ```bash
  curl -N http://localhost:3008/deliveries/<id>/events
  ```
  Keep it open, then in another terminal run the `assign-driver` and `status` requests; events appear instantly. Or open `/track` in the frontend and paste the delivery ID.
- Note: the Subject lives in memory, so run one instance of the Delivery Service (fine for this project).

## 6. Next.js pages (member4-frontend)

| Page | Rendering | Reason |
|---|---|---|
| `/track` | **CSR** | Opens an EventSource in the browser and updates live. Needs browser APIs, no SEO need. |
| `/deliveries` | **SSR** | Admin list must always be fresh (`dynamic = 'force-dynamic'`); the admin token stays on the server. |
| `/drivers` | **ISR** | Driver list changes slowly; cached and regenerated at most every 60 s (`revalidate = 60`). |
| `/how-delivery-works` | **SSG** | Static content built once at build time. |

## 7. NestJS building blocks

| Block | Delivery Service | Driver Service |
|---|---|---|
| Controller | `src/deliveries/deliveries.controller.ts`, `src/app.controller.ts` | `src/drivers/drivers.controller.ts`, `src/app.controller.ts` |
| Service | `deliveries.service.ts`, `delivery-events.service.ts`, `drivers-client.service.ts`, `orders-client.service.ts` | `drivers.service.ts` |
| Module | `app.module.ts`, `deliveries.module.ts`, `drivers-client.module.ts`, `orders-client.module.ts`, `common/common.module.ts` | `app.module.ts`, `drivers.module.ts`, `common/common.module.ts` |
| Pipes | global `ValidationPipe` in `main.ts`; `common/pipes/parse-object-id.pipe.ts` | same two |
| Interceptor | `common/interceptors/logging.interceptor.ts` | same |
| DTO | `create-delivery.dto.ts`, `update-delivery-status.dto.ts`, `assign-driver.dto.ts` | `create-driver.dto.ts`, `update-driver.dto.ts`, `driver-delivery.dto.ts`, `update-availability.dto.ts` |
| Guard | `common/guards/roles.guard.ts` + `roles.decorator.ts` (JWT + roles) | same |

## 8. Integration with teammates

- **Member 3 (Order Service) -> Delivery Service:** after an order is confirmed, Order Service calls `POST /deliveries` with the order data.
- **Delivery Service -> Member 3:** on every delivery change, `OrdersClientService` calls `PATCH {ORDER_SERVICE_URL}/orders/:orderId/delivery-status` with header `x-service-key` and body `{ deliveryId, status, driverId }`. It is best effort: failures are logged and never block the delivery.
  Member 3 must implement that one endpoint (the `mock-orders-service` folder shows the exact contract).
- **Delivery Service <-> Driver Service:** assign / release through `DriversClientService` with a service JWT, including rollback when the delivery update fails after the driver was reserved.

## 9. Deployment

| Item | Platform | URL |
|---|---|---|
| Delivery Service | Render (Docker, `render.yaml`) | `https://<fill-in>.onrender.com` |
| Driver Service | Render (Docker) | `https://<fill-in>.onrender.com` |
| Frontend (member4-frontend) | Vercel | `https://<fill-in>.vercel.app` |
| Databases | MongoDB Atlas | DeliveriesDB, DriversDB |

SSE needs a long-lived connection, so the NestJS services run on Render (not Vercel serverless).

Environment variable names:
- Delivery Service: `PORT`, `MONGODB_URI`, `DRIVER_SERVICE_URL`, `ORDER_SERVICE_URL`, `SERVICE_API_KEY`, `JWT_SECRET`, `AUTH_DISABLED`, `OBSERVE_APP_KEY`, `OBSERVE_APP_SECRET`
- Driver Service: `PORT`, `MONGODB_URI`, `JWT_SECRET`, `AUTH_DISABLED`, `OBSERVE_APP_KEY`, `OBSERVE_APP_SECRET`
- Frontend: `API_URL`, `DRIVER_API_URL`, `ADMIN_API_TOKEN`, `NEXT_PUBLIC_DELIVERY_URL`

## 10. Run and test locally

```bash
# Driver Service
cd driver-service && cp .env.example .env   # set MONGODB_URI, AUTH_DISABLED=true for local tests
npm install && npm run start:dev            # :3002

# Delivery Service
cd delivery-service && cp .env.example .env
npm install && npm run start:dev            # :3001

# Mock Order Service (optional, simulates Member 3)
cd mock-orders-service && node server.js    # :3003

# Frontend
cd member4-frontend && cp .env.example .env.local
npm install && npm run dev                  # :3000
```

PowerShell test sequence:

```powershell
$d = Invoke-RestMethod -Method Post http://localhost:3009/drivers -ContentType application/json `
  -Body (@{name="Omar";phone="01011111111";vehicleType="motorbike";vehicleNumber="ABC 123"} | ConvertTo-Json)
$o = Invoke-RestMethod -Method Post http://localhost:3003/orders -ContentType application/json -Body "{}"
$id = $o.delivery._id
Invoke-RestMethod -Method Patch "http://localhost:3008/deliveries/$id/assign-driver" -ContentType application/json -Body (@{driverId=$d._id} | ConvertTo-Json)
Invoke-RestMethod -Method Patch "http://localhost:3008/deliveries/$id/status" -ContentType application/json -Body '{"status":"picked_up"}'
```

Screenshots to add here: (1) Postman/PowerShell calls, (2) `curl -N` SSE stream receiving events, (3) the four frontend pages, (4) MongoDB collections, (5) deployed URLs working.
