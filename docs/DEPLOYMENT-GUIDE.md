# DineDash Deployment Guide (prepared; URLs still need team accounts)

## Deployment architecture
- Next.js frontend: deploy `frontend/` to Vercel or a Node container host. Set `NEXT_PUBLIC_API_URL` to the public Gateway base URL ending in `/api`.
- API Gateway: deploy `api-gateway/` as a persistent Node service (Render/Railway/Fly). Set `PORT`, plus every upstream URL in its source/config to the public service URLs.
- Auth and all 10 NestJS services: deploy each folder as a separate Node/Docker service on a persistent host. WebSocket/SSE/long-polling services must not use a serverless runtime with short request limits.
- MongoDB: use Atlas, with a unique database name per microservice; set each service's `MONGO_URI` to its own database path.

## Environment variables
Use each folder's `.env.example` as the authoritative list. Never commit secrets. Shared values must match across Auth/order/delivery/review/promotion as documented in the root README: `JWT_SECRET`, `SERVICE_API_KEY`, `WEBHOOK_SECRET`. Configure `SERVICE_TOKEN` for Reservation after generating a service token. Configure frontend `NEXT_PUBLIC_API_URL` only with the public Gateway URL.

## Deployment checklist
- [ ] Build and deploy Auth, Gateway, each of 10 microservices, and frontend.
- [ ] Add 10 separate Atlas database names and verify service connection logs.
- [ ] Set all required environment variables, secrets, and upstream service URLs.
- [ ] Run health checks and API smoke tests against public URLs.
- [ ] Test login/register, restaurant/menu, cart, checkout, coupon, order status, delivery SSE, reservation long polling, review, and webhook flows.
- [ ] Record actual public URLs in each student's documentation; no URLs are fabricated in this repo.
