# Member 1 Documentation – Restaurant Management

**Project:** DineDash – Restaurant Ordering, Delivery & Reservation Platform
**Owner:** Member 1 (Bishoy Saeed)
**Scope:** Restaurant Service, Menu Service, short-polling real-time feature, Next.js pages

---

## 1. Overview
Member 1 owns the restaurant catalogue of DineDash: the restaurants themselves and their menus. Other members depend on this data: Reservations (Member 2) need restaurant details, and Cart/Orders (Member 3) need menu items and prices.

| Item | Restaurant Service | Menu Service |
|---|---|---|
| Framework | NestJS 10 | NestJS 10 |
| Database | MongoDB `RestaurantsDB` | MongoDB `MenuDB` |
| Port | 3001 | 3002 |
| ODM | Mongoose | Mongoose |

```
 Browser (Next.js) ──► API Gateway ──┬─► Restaurant Service ──► RestaurantsDB
                                     └─► Menu Service ───────► MenuDB
                                              │
                          verifies restaurant │ (HTTP GET /restaurants/:id)
                                              ▼
                                       Restaurant Service
```

## 2. Data models

**Restaurant** (`RestaurantsDB.restaurants`)
| Field | Type | Notes |
|---|---|---|
| name | string | required |
| cuisine | string | required |
| address | string | required |
| phone | string | optional |
| imageUrl | string | optional, valid URL |
| openingHours | string | default `09:00-23:00` |
| isOpen | boolean | default `true` |
| createdAt / updatedAt | date | automatic (`timestamps: true`) |

**MenuItem** (`MenuDB.menuitems`)
| Field | Type | Notes |
|---|---|---|
| restaurantId | string | required, indexed, must be a valid existing restaurant |
| name | string | required |
| description | string | optional |
| price | number | required, ≥ 0 |
| category | string | required |
| imageUrl | string | optional |
| isAvailable | boolean | default `true` |
| createdAt / updatedAt | date | automatic |

## 3. API reference
All successful responses use the envelope `{ "success": true, "data": ..., "timestamp": "ISO date" }`. Errors use Nest's default `{ statusCode, message, error }`.

### Restaurant Service (`:3001`)
| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/restaurants?since=&cuisine=` | public | List; `since` returns only items updated after that ISO date |
| GET | `/restaurants/:id` | public | One restaurant (400 if id invalid, 404 if missing) |
| POST | `/restaurants` | admin | Create |
| PATCH | `/restaurants/:id` | admin | Partial update |
| DELETE | `/restaurants/:id` | admin | Delete |

### Menu Service (`:3002`)
| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/restaurants/:restaurantId/menu?since=&category=` | public | Menu of one restaurant |
| GET | `/menu-items/:id` | public | One item |
| GET | `/menu-items/bulk?ids=a,b,c` | public | Several items at once (used by Cart/Orders) |
| POST | `/menu-items` | admin | Create (verifies the restaurant exists) |
| PATCH | `/menu-items/:id` | admin | Partial update (restaurantId cannot change) |
| DELETE | `/menu-items/:id` | admin | Delete |

Example – create a menu item:
```http
POST /menu-items
Authorization: Bearer <admin JWT>
{ "restaurantId": "665f...", "name": "Margherita", "category": "Pizza", "price": 130 }
```
```json
{ "success": true, "data": { "_id": "...", "restaurantId": "665f...", "name": "Margherita", "price": 130, "isAvailable": true, "...": "..." }, "timestamp": "..." }
```

## 4. NestJS building blocks (per service)
| Block | Where | Purpose |
|---|---|---|
| Module | `restaurants.module.ts`, `menu.module.ts`, `app.module.ts` | Wires Mongoose model, JWT, controller, service |
| Controller | `restaurants.controller.ts`, `menu.controller.ts` | HTTP routes |
| Service | `restaurants.service.ts`, `menu.service.ts` | Business logic and DB access |
| DTO | `dto/create-*.dto.ts`, `dto/update-*.dto.ts` | Request shape with `class-validator` rules; Update DTOs use `PartialType` |
| Pipes | global `ValidationPipe` (whitelist + transform), `ParseObjectIdPipe` | Validates bodies and `:id` params |
| Guards | `JwtAuthGuard`, `RolesGuard` + `@Roles()` decorator | Only admins may write |
| Interceptor | `TransformInterceptor` | Wraps all responses in the common envelope |

## 5. Authentication / authorization
The Auth service issues JWTs signed with a shared `JWT_SECRET`. `JwtAuthGuard` verifies the token and attaches the payload (`{ sub, role }`) to the request; `RolesGuard` checks it against `@Roles('admin')`. Read endpoints are public; write endpoints return 401 (no/invalid token) or 403 (not admin).

## 6. Real-time feature – HTTP Short Polling
The client repeatedly sends a normal HTTP request on a timer:
1. First request loads everything.
2. Each following request (every 5 s) adds `?since=<newest updatedAt seen>`, so the server returns only changed records.
3. The client merges changed records into its list (add or update by `_id`).
4. Every 6th request performs a full refresh so **deleted** records disappear too.

Implemented in `frontend/lib/usePolling.ts` and used by `/live` (restaurant list) and the live menu on `/restaurants/[id]`. Changing a restaurant to Closed in `/admin` shows up on `/live` within about 5 seconds.

## 7. Integrations
- **Menu → Restaurant (own services):** creating a menu item calls `GET {RESTAURANT_SERVICE_URL}/restaurants/:id` and rejects the item if the restaurant doesn't exist.
- **Member 3 (Cart/Orders):** uses `GET /menu-items/bulk?ids=...` to validate items and read current prices and availability.
- **Member 2 (Reservations):** uses `GET /restaurants/:id` for name, address, opening hours and open/closed status.

## 8. Frontend (Next.js 14, App Router)
| Route | Rendering | Implementation |
|---|---|---|
| `/about` | **SSG** | static page, generated at build time |
| `/restaurants` | **ISR** | `export const revalidate = 30` + `fetch(..., { next: { revalidate: 30 } })` |
| `/restaurants/[id]` | **SSR** | `export const dynamic = 'force-dynamic'`, `cache: 'no-store'` |
| `/live` | **CSR** | `'use client'` + `usePolling` |
| `/admin` | **CSR** | `'use client'`; create/update/delete restaurants and menu items with a JWT |

## 9. Running locally
See `README.md`. Environment variables:

| Service | Variable | Example |
|---|---|---|
| both | `PORT` | `3001` / `3002` |
| both | `MONGO_URI` | `mongodb://127.0.0.1:27017/RestaurantsDB` |
| both | `JWT_SECRET` | same as Auth service |
| menu | `RESTAURANT_SERVICE_URL` | `http://localhost:3001` |
| frontend | `NEXT_PUBLIC_RESTAURANT_API`, `NEXT_PUBLIC_MENU_API` | service URLs |

## 10. Deployment (free-tier friendly)
**Database – MongoDB Atlas**
1. Create a free cluster, add a database user, and allow network access (`0.0.0.0/0` for the demo).
2. Copy the connection string and add the database names: `.../RestaurantsDB` and `.../MenuDB`.

**Services – Render (or Railway)**
1. New → Web Service → connect the GitHub repo, set **Root Directory** to `services/restaurant-service`.
2. Environment: Docker (a `Dockerfile` is included) or Node with Build `npm install && npm run build`, Start `node dist/main.js`.
3. Env vars: `MONGO_URI`, `JWT_SECRET`, plus `PORT` if the platform requires it.
4. Repeat for `services/menu-service` and also set `RESTAURANT_SERVICE_URL` to the deployed restaurant-service URL.
5. Free instances sleep when idle; open the URL once before a demo.

**Frontend – Vercel**
1. Import the repo, set **Root Directory** to `frontend`.
2. Env vars: `NEXT_PUBLIC_RESTAURANT_API`, `NEXT_PUBLIC_MENU_API` (deployed service URLs, or the API Gateway URL once available).
3. Deploy. Then run the seed script against the deployed services (`RESTAURANT_API=... MENU_API=... node scripts/seed.js`).

**Final deployed links** (fill in): Restaurant Service ___ · Menu Service ___ · Frontend ___

## 11. Testing checklist & screenshots
Use `requests.http` (VS Code REST Client) or Postman, and capture:
1. `GET /restaurants` returns the list with the envelope.
2. `POST /restaurants` as admin → 201; without a token → 401; as non-admin → 403.
3. Validation error: `POST /menu-items` with a bad id or negative price → 400.
4. `GET /restaurants/:id` with an invalid id → 400; unknown id → 404.
5. Menu creation for a non-existent restaurant → rejected (integration check).
6. `GET /restaurants?since=...` returns only recent changes.
7. MongoDB Atlas/Compass showing `RestaurantsDB` and `MenuDB`.
8. Frontend: `/restaurants` (ISR), `/restaurants/[id]` (SSR), `/live` (CSR), `/about` (SSG), `/admin`.
9. Polling demo: close a restaurant in `/admin` and show `/live` updating, ideally with the browser Network tab showing the repeating requests.
10. Deployment dashboards (Render, Vercel, Atlas) and live URLs.

## 12. Known limitations
- Short polling creates repeated requests (acceptable for the assignment; WebSockets or SSE would be more efficient).
- Deletions appear after the periodic full refresh (up to about 30 s).
- Restaurant deletion does not cascade to menu items.
