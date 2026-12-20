# DineDash Member 5 — Reviews and Promotions

## 1. Overview

Member 5 provides two independent NestJS microservices, separate MongoDB databases, signed webhook receivers, and a Next.js frontend feature.

- Review Service: reviews, eligibility, moderation, summaries, and review outbound events.
- Promotion Service: coupons, promotions, redemptions, and inbound order/delivery webhooks.
- Frontend: public and authenticated review/promotion experiences.

Detail links: [API](API.md), [integration contract](INTEGRATION_CONTRACT.md), [webhooks](WEBHOOKS.md), [deployment](DEPLOYMENT.md), [rendering](RENDERING-STRATEGIES.md), [building blocks](NESTJS-BUILDING-BLOCKS.md), [screenshots](SCREENSHOTS.md).

## 2. Architecture

```mermaid
flowchart LR
  Browser[Browser] --> Gateway[Team API Gateway]
  Browser --> Frontend[Next.js Frontend :3000]
  Frontend -->|local rewrites or NEXT_PUBLIC_API_URL| Gateway
  Gateway --> Auth[Team Authentication Service]
  Gateway --> Review[Review Service :3001]
  Gateway --> Promotion[Promotion Service :3002]
  Review --> Reviews[(ReviewsDB)]
  Promotion --> Promotions[(PromotionsDB)]
  Order[Order Service] -->|signed webhook| Review
  Delivery[Delivery Service] -->|signed webhook| Review
  Order -->|signed webhook| Promotion
  Delivery -->|signed webhook| Promotion
  Review -->|review.created/updated/deleted| Restaurant[Restaurant Service]
```

Local development bypasses the unavailable team gateway through Next.js rewrites in `frontend/next.config.ts`.

## 3. API endpoints and examples

The global prefixes are `/api` for each service.

### Review Service

| Method | Route | Access |
|---|---|---|
| POST | `/api/reviews` | User JWT |
| GET | `/api/reviews?restaurantId=&page=&limit=&sort=` | Public |
| GET | `/api/reviews/:id` | Public |
| PATCH | `/api/reviews/:id` | Owner JWT |
| DELETE | `/api/reviews/:id` | Owner or admin JWT |
| GET | `/api/reviews/restaurant/:restaurantId/summary` | Public |
| GET | `/api/reviews/me` | User JWT |
| GET | `/api/reviews/eligible/me` | User JWT |
| PATCH | `/api/admin/reviews/:id/status` | Admin JWT |
| POST | `/api/webhooks/orders` | Signed webhook |
| POST | `/api/webhooks/deliveries` | Signed webhook |
| GET | `/api/admin/webhooks` | Admin JWT |

Create review request:

```json
{
  "restaurantId": "restaurant-001",
  "orderId": "order-001",
  "rating": 5,
  "title": "Excellent meal",
  "comment": "Fast delivery and great food"
}
```

Successful response is wrapped by the global response interceptor:

```json
{
  "success": true,
  "data": { "_id": "<review-id>", "restaurantId": "restaurant-001", "rating": 5, "status": "visible" },
  "timestamp": "<iso-date>"
}
```

### Promotion Service

| Method | Route | Access |
|---|---|---|
| POST/GET | `/api/coupons?page=&limit=` | Admin JWT |
| PATCH/DELETE | `/api/coupons/:id` | Admin JWT |
| POST | `/api/coupons/validate` | User JWT |
| GET | `/api/coupons/available?restaurantId=` | User JWT |
| GET/POST/PATCH/DELETE | `/api/promotions` and `/api/promotions/:id` | Public GET; admin mutation |
| GET | `/api/admin/redemptions?page=&limit=` | Admin JWT |
| POST | `/api/webhooks/orders` | Signed webhook |
| POST | `/api/webhooks/deliveries` | Signed webhook |
| GET | `/api/admin/webhooks` | Admin JWT |

Coupon validation request:

```json
{ "code": "WELCOME10", "restaurantId": "restaurant-001", "subtotal": 50 }
```

Coupon validation response:

```json
{ "success": true, "data": { "valid": true, "discountAmount": 5, "finalTotal": 45 } }
```

## 4. Database schemas

### ReviewsDB

- `reviews`: `restaurantId`, `userId`, `userName`, `orderId`, `rating`, `title`, `comment`, `status`, `isVerifiedPurchase`, timestamps.
- `eligible_reviews`: `userId`, `restaurantId`, `orderId`, `used`, timestamps. Unique index: `{ userId: 1, orderId: 1 }`.
- `webhook_events`: `eventId`, `type`, `payload`, `status`, `attempts`, `error`. Unique event index.
- `webhook_deliveries`: outbound review delivery log.

### PromotionsDB

- `coupons`: code, type, value, limits, dates, restaurant scope, usedCount, createdBy.
- `promotions`: title, restaurantId, discountPercent, startsAt, endsAt, isActive.
- `redemptions`: couponId, couponCode, userId, orderId, discountAmount, status. Unique index: `{ couponId: 1, orderId: 1 }`.
- `webhook_events`: event idempotency and processing state.
- `webhook_deliveries`: delivery log.

## 5. Real-time feature: webhooks

**Method:** signed HTTP webhooks from Order and Delivery services.

**Why:** each service is notified immediately and independently; webhook events can be retried without re-running coupon or eligibility actions. HMAC-SHA256 authenticates the sender and the event store provides idempotency.

**Envelope:**

```json
{
  "id": "evt-001",
  "type": "order.created",
  "createdAt": "2026-12-18T12:00:00.000Z",
  "source": "order-service",
  "data": { "orderId": "order-001", "userId": "user-001", "restaurantId": "restaurant-001", "couponCode": "WELCOME10", "discountAmount": 5 }
}
```

Sign the exact raw UTF-8 request body:

```text
X-DineDash-Signature: sha256=<lowercase hex HMAC-SHA256(rawBody, WEBHOOK_SECRET)>
X-DineDash-Event-Id: evt-001
```

The receiver verifies the raw body with timing-safe comparison and rejects a header/event-id mismatch.

**Flow:** receive and validate → persist received → claim processing → execute action → mark processed or failed; a retry of failed re-runs the action, while processed records return duplicate acknowledgement. E11000 insert races return duplicate acknowledgement.

Test locally:

```powershell
& ".\services\promotion-service\node_modules\.bin\ts-node.cmd" ".\scripts\send-webhook.ts" "http://localhost:3011/api/webhooks/orders" "order.created"
& ".\services\promotion-service\node_modules\.bin\ts-node.cmd" ".\scripts\send-webhook.ts" "http://localhost:3011/api/webhooks/orders" "order.created"
```

Postman and `member5.http` contain signed webhook examples.

## 6. Next.js rendering

| Page | Method | Reason |
|---|---|---|
| `/promotions` | SSG | Stable public catalog can be generated once and remain resilient through build-time fallback |
| `/restaurants/[id]/reviews` | ISR, 60 seconds | Restaurant reviews change periodically while preserving cached public delivery |
| `/coupons` | SSR | Coupon availability depends on the request-time authenticated user |
| `/reviews/new` | CSR | Interactive rating, eligible-order selection, auth and submission feedback |
| `/reviews/me` | CSR | User-specific interactive edit/delete state |
| `/admin` | CSR | Interactive authorization and CRUD/moderation operations |

## 7. NestJS building blocks

- Controller: [review controller](../../services/review-service/src/reviews/reviews.controller.ts), [promotion controller](../../services/promotion-service/src/promotions/promotions.controller.ts).
- Service: [review service](../../services/review-service/src/reviews/reviews.service.ts), [coupon service](../../services/promotion-service/src/coupons/coupons.service.ts).
- Module: feature and root modules in both `src/...module.ts` files.
- DTO: review/coupon/promotion/webhook DTO folders use class-validator and Swagger metadata.
- Pipes: global ValidationPipe, pagination pipes, object-ID pipe, and uppercase code pipe.
- Interceptor: logging and response-transform interceptors are registered globally in both `main.ts` files.
- Guard: JWT, roles, and webhook-signature guards; JWT strategies are module-provided.
- Module examples should be checked with exact line numbers before final PDF/export using each IDE line number view.

## 8. Team integration

The team API Gateway and Auth Service remain external. Use shared JWT claim `sub`, `email`, `name`, and `role`; the team also supplies the final webhook secret and event names.

Assumed Order lookup response:

```json
{ "belongsToUser": true, "completed": true, "restaurantId": "restaurant-001" }
```

Assumed webhook sources: `order-service`, `delivery-service`, `restaurant-service`.

## 9. Deployment

Production artifacts:

- `render.yaml` defines the two Docker services.
- `services/*/Dockerfile` are multi-stage and run as non-root users.
- `frontend/vercel.json` and `frontend/next.config.ts` prepare Vercel hosting.
- URLs are placeholders until deployment.

Environment names: `MONGODB_URI`, `JWT_SECRET`, `WEBHOOK_SECRET`, `CORS_ORIGINS`, `PORT`, `MOCK_EXTERNAL_SERVICES`, `ORDER_SERVICE_URL`, `RESTAURANT_SERVICE_WEBHOOK_URL`, `NEXT_PUBLIC_API_URL`, `REVIEW_SERVICE_URL`, `PROMOTION_SERVICE_URL`.

See [deployment guide](DEPLOYMENT.md). Run deployment smoke checks with:

```powershell
& ".\scripts\smoke-deployment.ps1" -ReviewBaseUrl "<REVIEW_SERVICE_URL>" -PromotionBaseUrl "<PROMOTION_SERVICE_URL>" -WebhookSecret "<WEBHOOK_SECRET>"
```

## 10. Run, test, and screenshots

```powershell
docker compose -f docker-compose.member5.yml up -d --build
docker compose -f docker-compose.member5.yml ps
npm.cmd --prefix ".\frontend" run dev
```

Build and test commands:

```powershell
npm.cmd --prefix ".\services\review-service" run build
npm.cmd --prefix ".\services\review-service" test -- --runInBand
npm.cmd --prefix ".\services\review-service" run test:e2e -- --runInBand
npm.cmd --prefix ".\services\promotion-service" run build
npm.cmd --prefix ".\services\promotion-service" test -- --runInBand
npm.cmd --prefix ".\services\promotion-service" run test:e2e -- --runInBand
npm.cmd --prefix ".\frontend" run build
npm.cmd --prefix ".\frontend" run lint
```

Screenshot placeholders are listed in [SCREENSHOTS.md](SCREENSHOTS.md). Add desktop/mobile PNG files under `docs/member5/screenshots/` before submission.
