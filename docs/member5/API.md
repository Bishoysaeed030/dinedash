# API Reference

The API Gateway prefixes routes with `/api`. Swagger is available on each service at `/api/docs`.

## Review Service

| Method | Route | Access | Description |
|---|---|---|---|
| POST | `/api/reviews` | user | Create review |
| GET | `/api/reviews?restaurantId=&page=&limit=&sort=` | public | Paginated reviews |
| GET | `/api/reviews/:id` | public | Get review |
| PATCH | `/api/reviews/:id` | owner | Update review |
| DELETE | `/api/reviews/:id` | owner/admin | Delete review |
| GET | `/api/reviews/restaurant/:restaurantId/summary` | public | Average/count/distribution |
| GET | `/api/reviews/me` | user | My reviews |
| PATCH | `/api/admin/reviews/:id/status` | admin | Hide/show review |
| POST | `/api/webhooks/orders` | signed webhook | Consume order events |
| POST | `/api/webhooks/deliveries` | signed webhook | Consume delivery events |
| GET | `/api/admin/webhooks` | admin | Webhook delivery log |
| GET | `/api/health` | public | Process liveness plus database state |
| GET | `/api/health/ready` | public | MongoDB readiness |
| GET | `/api/reviews/eligible/me` | user | Unused eligible orders for the current user |

Create review request:

```json
{ "restaurantId":"restaurant-001","orderId":"order-001","rating":5,"title":"Excellent","comment":"Fast and delicious" }
```

## Promotion Service

| Method | Route | Access | Description |
|---|---|---|---|
| POST | `/api/coupons` | admin | Create coupon |
| GET | `/api/coupons` | admin | List coupons |
| PATCH | `/api/coupons/:id` | admin | Update coupon |
| DELETE | `/api/coupons/:id` | admin | Delete coupon |
| POST | `/api/coupons/validate` | user | Validate coupon |
| GET | `/api/coupons/available?restaurantId=` | user | Available coupons |
| GET | `/api/promotions?restaurantId=` | public | Active promotions |
| POST/PATCH/DELETE | `/api/promotions...` | admin | Promotion CRUD |
| GET | `/api/admin/redemptions` | admin | Redemptions |
| POST | `/api/webhooks/orders` | signed webhook | Consume order events |
| POST | `/api/webhooks/deliveries` | signed webhook | Consume delivery events |
| GET | `/api/admin/webhooks` | admin | Webhook delivery log |

Validation request:

```json
{ "code":"WELCOME10","restaurantId":"restaurant-001","subtotal":50 }
```

Validation success:

```json
{ "valid":true,"discountAmount":5,"finalTotal":45 }
```
