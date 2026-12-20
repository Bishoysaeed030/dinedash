# DineDash — Integrated Team Workspace

This folder combines the five submitted work packages while preserving the ten NestJS services. It adds one shared API Gateway, a small shared Authentication Service, and one Next.js frontend assembled from the submitted pages.

## 1. Architecture

```mermaid
flowchart TB
  FE[Next.js Frontend :3000] --> GW[API Gateway :4000]
  GW --> AUTH[Authentication Service :4012]
  GW --> R[Restaurant :3001]
  GW --> M[Menu :3002]
  GW --> C[Cart :3003]
  GW --> O[Order :3004]
  GW --> RS[Reservation :3006]
  GW --> T[Table :3007]
  GW --> D[Delivery :3008]
  GW --> DR[Driver :3009]
  GW --> RV[Review :3010]
  GW --> P[Promotion :3011]
  R --> RDB[(RestaurantsDB)]
  M --> MDB[(MenuDB)]
  C --> CDB[(CartDB)]
  O --> ODB[(OrdersDB)]
  RS --> RSDB[(reservations_db)]
  T --> TDB[(tables_db)]
  D --> DDB[(DeliveriesDB)]
  DR --> DRDB[(DriversDB)]
  RV --> RVDB[(ReviewsDB)]
  P --> PDB[(PromotionsDB)]
  O -->|create delivery / update delivery status| D
  D -->|assign / release driver| DR
  RS -->|restaurant / order / table checks| R
  RS --> O
  RS --> T
  O -->|menu lookup| M
  O -->|order.completed webhook| RV
  O -->|order.cancelled webhook| P
  RV -->|order lookup| O
```

The Mongo databases are logically separate. For local development, the supplied `docker-compose.yml` runs one MongoDB server with a different database name per service.

## 2. Local startup (Windows)

Requirements: Node.js 20+ (Node 22 recommended), npm, and Docker Desktop.

1. Extract this folder.
2. Run `setup-env.ps1` in PowerShell.
3. Open `auth-service/.env`, and set a long random `JWT_SECRET` and `SERVICE_API_KEY`.
4. Use the exact same `JWT_SECRET` in every service `.env`.
5. Use the same `SERVICE_API_KEY` in `auth-service`, `services/order-service`, and `services/delivery-service`.
6. Use the same `WEBHOOK_SECRET` in `services/order-service`, `services/review-service`, and `services/promotion-service`.
7. Start MongoDB:
   ```powershell
   docker compose up -d
   ```
8. Install dependencies:
   ```powershell
   .\install-all.bat
   ```
9. Start all applications:
   ```powershell
   .\start-all.bat
   ```

The script opens separate terminal windows for the gateway, auth service, ten microservices, and frontend. The frontend is at `http://localhost:3000`; the gateway health endpoint is `http://localhost:4000/health`.

## 3. One-time service token for Reservation -> Table / Order

Reservation Service calls Table Service and Order Service using a service-role JWT. After Auth and Gateway are running, run:

```powershell
$body = '{"serviceName":"reservation-service"}'
$result = Invoke-RestMethod -Method Post `
  -Uri 'http://localhost:4000/api/auth/service-token' `
  -Headers @{ 'x-service-key' = 'YOUR_SERVICE_API_KEY' } `
  -ContentType 'application/json' -Body $body
$result.accessToken
```

Copy the returned token into `services/reservation-service/.env` as `SERVICE_TOKEN=...`. The same token is used for its Table and Order calls.

## 4. API Gateway routes

All frontend API requests use `http://localhost:4000/api`.

| Public path | Upstream |
|---|---|
| `/api/restaurants` and `/api/restaurants/:id` | Restaurant Service |
| `/api/restaurants/:id/menu`, `/api/menu-items` | Menu Service |
| `/api/cart` | Cart Service |
| `/api/orders` | Order Service |
| `/api/reservations` | Reservation Service |
| `/api/tables` | Table Service |
| `/api/deliveries` | Delivery Service (SSE is proxied) |
| `/api/drivers` | Driver Service |
| `/api/reviews`, `/api/admin/reviews` | Review Service |
| `/api/promotions`, `/api/coupons`, `/api/admin/redemptions` | Promotion Service |
| `/api/review/webhooks/*` | Review Service `/api/webhooks/*` |
| `/api/promotion/webhooks/*` | Promotion Service `/api/webhooks/*` |
| `/api/auth/*` | Authentication Service |
| `/socket.io/*` | Order Service (Socket.IO) |

Review and Promotion have overlapping webhook paths in their original code. The gateway exposes separate public prefixes for them.

## 5. Integration changes made

- Assigned non-conflicting ports: Member 1 `3001/3002`, Member 3 `3003/3004`, Member 2 `3006/3007`, Member 4 `3008/3009`, Member 5 `3010/3011`.
- Updated the Reservation -> Order service client to use the Order Service port and a service JWT.
- Added the missing `PATCH /orders/:orderId/delivery-status` callback, protected by `x-service-key`, so Delivery can report status to Order.
- When an order is confirmed, Order Service attempts to create its Delivery record.
- Order Service sends signed `order.completed` and `order.cancelled` webhook events to Review and Promotion.
- Review Service now reads the actual Order Service response (`userId`, `status`, `restaurantId`) and signs its service JWT with the shared secret.
- Frontend API helpers point to the shared gateway; pages from the submitted Reservation, Order/Cart, Delivery, Review, and Promotion frontends were copied into the main frontend.
- Added a minimal Auth Service with register/login and a protected service-token endpoint. Public registration creates customer accounts only. An admin account can be bootstrapped by setting `ADMIN_EMAIL` and `ADMIN_PASSWORD` before the first Auth Service start.

## 6. Important notes

- No real `.env` or `.env.local` files were copied into this workspace. Only `.env.example` files are included. Do not commit secrets.
- Set all shared secrets consistently, or JWT and webhook verification will fail.
- The Auth Service is a new shared component because none of the five uploaded ZIPs contained an Authentication Service.
- The integration bundle is prepared from the uploaded source, but it has **not yet been installed, built, or run against your local MongoDB**. The first run may reveal version-specific or project-specific issues. Keep the original ZIPs as backups.
- Payment and GPS remain simulated as agreed by the team.
