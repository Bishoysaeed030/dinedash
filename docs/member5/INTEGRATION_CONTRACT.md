# Integration Contract

## Authentication

Bearer JWT: payload `{ sub, email, name, role }`. Shared `JWT_SECRET`. Roles: `user`, `admin`, `restaurant_owner`.

## Environment URLs

- `NEXT_PUBLIC_API_URL` — frontend gateway URL
- `ORDER_SERVICE_URL` — Review Service order lookup base
- `ORDER_SERVICE_WEBHOOK_URL` — optional promotion notification target
- `RESTAURANT_SERVICE_WEBHOOK_URL` — review-rating update target
- `WEBHOOK_SECRET` — shared across all webhook producers/receivers
- `JWT_SECRET` — shared by Auth and both Member 5 services

## Consumer contracts

Member 3 calls `POST /api/coupons/validate` with `{ code, restaurantId, subtotal }`.

Member 3 sends `order.created`, `order.completed`, and `order.cancelled` to both `/api/webhooks/orders` endpoints.

Member 4 sends `delivery.delivered` to both `/api/webhooks/deliveries` endpoints.

Member 1 receives review events at `RESTAURANT_SERVICE_WEBHOOK_URL`. Payload data must include `reviewId`, `restaurantId`, and `rating`.

## Headers

Every webhook request must include:

- `X-DineDash-Signature: sha256=<hex>`
- `X-DineDash-Event-Id: <envelope id>`
- `Content-Type: application/json`

The signature is HMAC-SHA256 over the exact UTF-8 bytes of the JSON request body, using shared `WEBHOOK_SECRET`. The header event ID must equal the envelope `id`. Review and Promotion receivers validate event type/source and required data fields.

## Assumptions to confirm with teammates

- Order lookup returns `{ belongsToUser, completed, restaurantId }` for `GET /orders/:id`.
- Order, delivery, and review producers use the event sources `order-service`, `delivery-service`, and `review-service`.
- Each producer sends the envelope fields `id`, `type`, `createdAt`, `source`, and `data`.
- The browser JWT cookie remains `dinedash_token`; the team Auth Service should agree on that cookie or provide a compatible handoff contract.
