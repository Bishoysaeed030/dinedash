# DineDash — Member 3 Documentation (Order & Cart)

> Draft generated from the current integrated source. Validate request/response examples and run the services before submission.

## 1. Overview

| Service | Port | MongoDB | Purpose |
|---|---:|---|---|
| Cart Service | 3003 | `CartDB` | Keeps each user's cart, validates menu item details/availability against Menu Service, prevents mixed-restaurant carts, updates quantities and removes items. |
| Order Service | 3004 | `OrdersDB` | Creates orders from menu item IDs, obtains current names/prices from Menu Service, verifies availability and single-restaurant order, stores order status, and coordinates delivery/status updates. |

Each service is a separate NestJS app and uses its own Mongo database. They communicate with other services over HTTP, not by sharing collections.

## 2. Architecture / integrations

```mermaid
flowchart LR
  FE[Next.js Frontend] --> GW[API Gateway :4000]
  GW --> C[Cart Service :3003]
  GW --> O[Order Service :3004]
  C --> MDB[(Menu Service / MenuDB)]
  O --> MDB
  O --> D[Delivery Service :3008]
  D --> O
  O --> RV[Review Service :3010]
  O --> P[Promotion Service :3011]
  C --> CDB[(CartDB)]
  O --> ODB[(OrdersDB)]
```

- Cart → Menu: fetches current menu item details and availability before adding an item.
- Order → Menu: verifies every item and uses server-side menu prices; client-supplied prices are not trusted.
- Order → Delivery: when an order is confirmed, it attempts to create a delivery.
- Delivery → Order: sends delivery status through the protected callback.
- Order → Review / Promotion: sends signed webhook events for completed/cancelled orders.
- Frontend accesses these services through the shared API Gateway.

## 3. API endpoints

### Cart Service (`/cart`)

| Method | Path | Purpose |
|---|---|---|
| GET | `/cart/:userId` | Get or create user's cart |
| POST | `/cart/:userId/items` | Add menu item |
| PATCH | `/cart/:userId/items/:menuItemId` | Change quantity |
| DELETE | `/cart/:userId/items/:menuItemId` | Remove item |
| DELETE | `/cart/:userId` | Clear cart |

All routes use `JwtAuthGuard`.

Example add request:
```json
{ "menuItemId": "665f00000000000000000001", "quantity": 2 }
```
Response is the formatted cart containing user ID, items and calculated total (actual response shape should be captured from a running service).

### Order Service (`/orders`)

| Method | Path | Purpose |
|---|---|---|
| POST | `/orders` | Create order from item IDs and delivery details |
| GET | `/orders/user/:userId` | List a user's orders |
| GET | `/orders/:orderId` | Get order |
| PATCH | `/orders/:orderId/status` | Update order status |
| PATCH | `/orders/:orderId/delivery-status` | Delivery Service callback; service-key protected |
| PATCH | `/orders/:orderId/cancel` | Cancel order |

Create request:
```json
{
  "userId": "user-123",
  "items": [{ "menuItemId": "665f00000000000000000001", "quantity": 2 }],
  "deliveryAddress": "12 Example Street",
  "customerName": "Demo Customer",
  "customerPhone": "01000000000",
  "deliveryFee": 25
}
```
The service calculates the total using the Menu Service's current price and persists status `pending`. Capture a real response from Postman after running locally.

## 4. Database schemas

### `CartDB` — Cart collection
- `userId`: string, unique
- `items[]`: menuItemId, restaurantId, name, quantity, unitPrice
- `createdAt`, `updatedAt`: timestamps

### `OrdersDB` — Order collection
- `userId`, `restaurantId`: indexed strings
- `items[]`: menuItemId, name, quantity, unitPrice
- `totalPrice`: number
- `status`: pending / confirmed / preparing / ready / completed / cancelled
- `deliveryAddress`: string
- `customerName`, `customerPhone`: optional strings
- `deliveryFee`: number, default 0
- `deliveryId`, `deliveryStatus`, `driverId`: optional delivery tracking fields
- `createdAt`, `updatedAt`: timestamps

## 5. Real-time feature — WebSockets

Order Service uses Socket.IO via `OrderGateway` to notify clients when order status changes. The gateway emits the updated order to the order-specific tracking room when `updateOrderStatus` runs.

Event flow:
1. Client connects to the Order Service Socket.IO endpoint.
2. Client subscribes/joins the room for the relevant order ID (follow the implemented gateway's event names).
3. Admin/status action updates the order through `PATCH /orders/:orderId/status`.
4. Order Service persists the status, then emits the update through `OrderGateway`.
5. Tracking UI receives the new status without refreshing.

Test: open order tracking in one browser tab, update status from Postman/admin in another, and capture the tracking page plus Network/Socket.IO evidence. Verify actual event/room names against `src/order/order.gateway.ts`.

## 6. Next.js rendering methods

| Route | Method | Reason |
|---|---|---|
| `/cart` | CSR | Interactive quantity changes, remove/clear cart and user state |
| `/orders` | CSR | User-driven order creation/listing and updates |
| `/order-tracking/[id]` | CSR | Live order tracking and WebSocket updates |
| `/receipt/[id]` | SSR | Fetch a specific receipt on the server per request |
| `/how-ordering-works` | SSG | Static explanatory content |
| `/order-now` | ISR | Cached menu/order landing content with periodic revalidation |

Confirm the page files and build output in the current frontend; routes may be combined or changed in later merges.

## 7. NestJS building blocks

| Component | Location / example |
|---|---|
| Controller | `services/cart-service/src/cart/cart.controller.ts`; `services/order-service/src/order/order.controller.ts` |
| Service | `.../cart/cart.service.ts`; `.../order/order.service.ts` |
| Module | `.../cart/cart.module.ts`; `.../order/order.module.ts`; respective `app.module.ts` |
| DTO | Cart `add-to-cart.dto.ts`, `update-cart.dto.ts`; Order `dto/create-order.dto.ts`, `dto/update-order-status.dto.ts` |
| Guard | Cart `common/jwt-auth.guard.ts`; Order `common/jwt-auth.guard.ts`, `common/service-key.guard.ts` |
| Pipe | Global `ValidationPipe` configured in each `main.ts`; a named custom ObjectId pipe is still recommended for routes with Mongo IDs |
| Interceptor | Cart and Order `logging.interceptor.ts` (verify registration in module/main before documenting as active) |

## 8. Local testing

1. Start MongoDB and shared Auth/Gateway.
2. Start Menu Service, Cart Service and Order Service.
3. Register/login and use a valid JWT.
4. Add a menu item to cart; test quantity update, remove and clear.
5. Submit an order with valid menu IDs; test invalid/unavailable items and mixed restaurant IDs.
6. Update order status and verify WebSocket tracking.
7. Confirm delivery creation and delivery-status callback.
8. Confirm signed `order.completed` / `order.cancelled` webhook delivery.
9. Save screenshots of successful requests, validation failures, database records and live tracking.

## 9. Deployment

Deploy Cart and Order as independent NestJS web services, with separate Atlas database names/credentials. Configure environment variable names from each `.env.example` (never document secret values), plus `MENU_SERVICE_URL`, `DELIVERY_SERVICE_URL`, `REVIEW_SERVICE_WEBHOOK_URL`, `PROMOTION_SERVICE_WEBHOOK_URL`, `JWT_SECRET`, and `SERVICE_API_KEY` / `WEBHOOK_SECRET` where applicable. Add the final online URLs after deployment.

## Checkout coupon integration (added in the integrated version)
- Checkout page: `frontend/app/orders/page.tsx` accepts an optional coupon code and sends it to Order Service.
- DTO: `services/order-service/src/order/dto/create-order.dto.ts` includes `couponCode`.
- Order Service computes a server-side subtotal from current Menu Service prices, then validates the coupon by calling Promotion Service `/api/coupons/validate` with the signed-in user's bearer token. Client-provided price values are not trusted.
- Order schema stores `subtotal`, `discountAmount`, `couponCode`, and final `totalPrice`.
- When a coupon order is created, Order Service emits signed `order.created`; Promotion Service records redemption and increments coupon usage. Cancellation emits `order.cancelled` and rolls back redemption.
- Configure `PROMOTION_SERVICE_URL` in Order Service environment. Webhook endpoints require the same `WEBHOOK_SECRET` in Order, Promotion and Review services.

## Authorization hardening
- Order creation uses the JWT `sub` as the customer ID rather than trusting the request body.
- Customers can read/cancel only their own orders; order status changes require an admin role.
- Cart endpoints verify that the JWT subject matches the cart owner (admins may manage carts).

## Custom Pipe
- `services/order-service/src/common/parse-object-id.pipe.ts` validates Mongo ObjectIds on order-ID routes and is registered in `OrderModule`.
