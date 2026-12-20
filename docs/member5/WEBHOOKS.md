# Webhooks

## Envelope

```json
{
  "id":"evt_uuid",
  "type":"order.delivered",
  "createdAt":"2026-12-18T12:00:00.000Z",
  "source":"order-service",
  "data":{}
}
```

`id` must match `X-DineDash-Event-Id`. `createdAt` must be ISO-8601. Data requirements are event-specific and validated before processing.

## Security and raw body

Nest services enable `rawBody: true`. Producers calculate HMAC-SHA256 over the exact UTF-8 bytes sent in the JSON request body:

```text
X-DineDash-Signature: sha256=<hex HMAC-SHA256(raw request body, WEBHOOK_SECRET)>
X-DineDash-Event-Id: <event id>
Content-Type: application/json
```

Receivers reject missing IDs, header/envelope mismatch, unsupported event types, invalid event data, or signature mismatch. Invalid signatures are `401`.

## Idempotency and processing states

Webhook events use a unique `eventId` index and a processing record with:

- `received`
- `processing`
- `processed`
- `failed`

A processed event is acknowledged as duplicate and skipped. A failed event remains retryable and is claimed again by a later delivery. A MongoDB duplicate-key race is acknowledged as duplicate rather than causing `500`.

## Automatic actions

- `order.created`: Promotion Service records a unique `(couponId, orderId)` redemption and conditionally increments coupon `usedCount` only for a newly inserted redemption.
- `order.completed` / `delivery.delivered`: Review Service creates the `(userId, orderId)` eligibility record once.
- `order.cancelled`: Promotion Service rolls back applied redemptions and decrements usage safely.
- `delivery.delivered`: Promotion and Review receivers accept delivery envelope data; loyalty issuance is optional and not enabled unless implemented and documented.

## Outbound retry

Review Service emits `review.created`, `review.updated`, and `review.deleted`. Delivery uses 3 attempts with 500ms, 1000ms exponential backoff. Results are written to `webhook_deliveries`.

## Test

Set a deterministic ID for replay testing:

```powershell
$env:WEBHOOK_EVENT_ID="evt-test-order-created-001"
& ".\services\promotion-service\node_modules\.bin\ts-node.cmd" ".\scripts\send-webhook.ts" "http://localhost:3011/api/webhooks/orders" "order.created"
```

Send the same ID twice to verify duplicate acknowledgement; repeat after an intentional failed action to verify that failed events retry.
