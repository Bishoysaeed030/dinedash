# Deployment

## MongoDB Atlas

Create separate databases: `ReviewsDB` and `PromotionsDB`. Allow the hosting provider IP/network or Atlas trusted IP range. Set each service's `MONGODB_URI` to its own database.

## Render/Railway/Fly.io

Deploy each service with its Dockerfile and set:

- Review: `PORT=3001`, `MONGODB_URI`, `JWT_SECRET`, `WEBHOOK_SECRET`, `CORS_ORIGINS`, `MOCK_EXTERNAL_SERVICES=false`, `ORDER_SERVICE_URL`, `RESTAURANT_SERVICE_WEBHOOK_URL`
- Promotion: `PORT=3002`, `MONGODB_URI`, `JWT_SECRET`, `WEBHOOK_SECRET`, `CORS_ORIGINS`, `ORDER_SERVICE_WEBHOOK_URL`

## Vercel

Set `NEXT_PUBLIC_API_URL` to the public API Gateway URL, including `/api`. Deploy `frontend` as the root directory.

## CORS and webhooks

Configure gateway CORS for the Vercel origin. Register deployed HTTPS webhook URLs with Member 1, Member 3, and Member 4. Use the same production `WEBHOOK_SECRET` in every Member 5 and producer service.

# Deployment Guide

## Deployment platforms

- Atlas: separate `ReviewsDB` and `PromotionsDB` databases.
- Render: use `render.yaml` or deploy each service with its own Dockerfile.
- Vercel: deploy the `frontend` directory and set `NEXT_PUBLIC_API_URL` to the team Gateway base including `/api`.

## Environment names only

Review: `MONGODB_URI`, `JWT_SECRET`, `WEBHOOK_SECRET`, `CORS_ORIGINS`, `PORT`, `MOCK_EXTERNAL_SERVICES`, `ORDER_SERVICE_URL`, `RESTAURANT_SERVICE_WEBHOOK_URL`.

Promotion: `MONGODB_URI`, `JWT_SECRET`, `WEBHOOK_SECRET`, `CORS_ORIGINS`, `PORT`.

Frontend: `NEXT_PUBLIC_API_URL`, `REVIEW_SERVICE_URL`, `PROMOTION_SERVICE_URL`.

Do not commit secret values. Use platform secret managers.

## Production review steps

1. Create two Atlas databases and restrict network access.
2. Deploy Review and Promotion Docker images.
3. Set exact HTTPS origins in `CORS_ORIGINS`.
4. Set the shared team JWT and webhook secrets.
5. Configure the team Gateway and remove direct local Next.js rewrites where appropriate.
6. Register Order, Delivery, and Restaurant webhook URLs.
7. Verify `/api/health`, `/api/health/ready`, Swagger policy, and public reads.

## Smoke test

```powershell
& ".\scripts\smoke-deployment.ps1" `
  -ReviewBaseUrl "<REVIEW_SERVICE_URL>" `
  -PromotionBaseUrl "<PROMOTION_SERVICE_URL>" `
  -WebhookSecret "<WEBHOOK_SECRET>"
```

The script checks health, readiness, Swagger, public promotions, a signed webhook, and duplicate resend. It requires deployed URLs and the shared webhook secret.
