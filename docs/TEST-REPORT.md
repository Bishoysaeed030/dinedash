# DineDash: Local Build and Test Report

Date: 2026-12-21. Environment: Windows 11, Node 26, local test MongoDB (single instance, one database per service).
Scope: build verification and manual end-to-end testing of `DineDash-Integrated`. Nothing was deployed.

## 1. Build result
| App | Port | Result |
|---|---|---|
| api-gateway (Express, no build step) | 4000 | starts, `/health` OK |
| auth-service | 4012 | builds, runs |
| restaurant-service | 3001 | builds, runs |
| menu-service | 3002 | builds, runs |
| cart-service | 3003 | builds, runs |
| order-service | 3004 | builds, runs |
| reservation-service | 3006 | builds, runs |
| table-service | 3007 | builds, runs |
| delivery-service | 3008 | builds, runs |
| driver-service | 3009 | builds, runs |
| review-service | 3010 | builds, runs |
| promotion-service | 3011 | builds, runs |
| frontend (Next.js 14) | 3000 | builds, 19 pages return HTTP 200 |

## 2. End-to-end checks (through the gateway, `http://localhost:4000/api`)
| Flow | Result |
|---|---|
| Register / login (customer, seeded admin) | pass |
| Admin creates restaurant and menu item (Menu validates restaurant) | pass |
| Cart: add item; reading another user's cart | pass; 403 as expected |
| Order create; customer changing status | pass; 403 as expected |
| Admin confirms order, which creates a delivery | pass |
| Assign driver, picked_up, on_the_way, delivered | pass; driver released |
| SSE delivery stream through gateway | pass |
| Delivered, order auto-completed, `order.completed` webhook, verified review | pass (after fix 1) |
| Review summary (average / count) | pass |
| Coupon create; order with `SAVE10` (100 - 10 = 90) | pass |
| Table create; reservation marks table reserved | pass |
| Table long polling `/tables/updates` | pass |
| Socket.IO handshake through gateway | pass |

## 3. Browser checks
Login, restaurants (ISR), restaurant page (SSR, add to cart), cart, checkout with coupon (300 to 270 EGP),
order tracking page updating live over WebSocket (Pending to Preparing, no reload), reservations form, track page (SSE),
live restaurants (CSR short polling).

## 4. Fixes made
1. **Order auto-complete.** `services/order-service/src/order/order.service.ts` (`updateDeliveryStatus`): when a delivery
   becomes `delivered`, the order becomes `completed` atomically, is pushed over WebSocket, and the `order.completed` webhook
   fires once. Previously orders stayed `confirmed`, so reviews were never unlocked.
2. **Hardcoded test user id.** `frontend/app/cart/page.tsx`, `frontend/app/orders/page.tsx`, `frontend/lib/order-api.ts`:
   removed the `afnan-test` fallback that caused 403 requests on first load; logged-out users are sent to `/login`.

## 5. Known issues and not tested
- Jest specs fail to load (ESM config) in the generated NestJS stub tests, 0 tests run. Not fixed.
- Mongoose warning "duplicate index eventId" in review-service and promotion-service (harmless).
- Not tested: admin pages, driver flow in the UI, reservation booking through the UI, long polling with a version change.
- Not done: online deployment, real documentation screenshots, `SERVICE_TOKEN` setup on the deployment.
- The Atlas password was pasted in chat; change it after the project.

## 6. How to reproduce locally
1. Copy each `.env.example` to `.env`; use the same `JWT_SECRET` everywhere, the same `SERVICE_API_KEY` in auth, order and
   delivery, and the same `WEBHOOK_SECRET` in order, review and promotion.
2. Start MongoDB (docker compose, or any local MongoDB) and set `MONGO_URI` / `MONGODB_URI` per service.
3. `npm install` and `npm run build` in each app, then start the services, the gateway and the frontend.
4. Create the reservation service token (README section 3) and put it in `SERVICE_TOKEN`.
