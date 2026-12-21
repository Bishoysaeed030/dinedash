# Multi-service containers (for hosts with few free containers)

The root `Dockerfile` builds the API gateway, auth and all 10 services into one image. At runtime, environment variables
choose what a container runs, so four containers cover the whole backend:

| Container | Runs | Public entry |
|---|---|---|
| dd-core | API gateway (public) + auth + restaurant + menu | gateway on `$PORT` |
| dd-orders | cart + order + promotion | `router.js` (`/cart`, `/orders`, `/socket.io`, `/api`) |
| dd-booking | reservation + table + review | `router.js` (`/reservations`, `/tables`, `/reviews`, `/api`) |
| dd-delivery | delivery + driver | `router.js` (`/deliveries`, `/drivers`) |

Variables: `SERVICES=dir:port:PREFIX,...`, `ROUTES=/path=port,...`, `GATEWAY=1` (gateway instead of router), and per-service
variables as `PREFIX__NAME` (for example `CART__MONGO_URI` becomes `MONGO_URI` for the cart service only). Shared variables
(`JWT_SECRET`, `SERVICE_API_KEY`, `WEBHOOK_SECRET`) are unprefixed. The frontend is deployed as its own container (Render).
`start-bundle.sh` starts the services; `router.js` is a small dependency-free path router that also streams SSE and
forwards WebSocket upgrades.

## Live deployment (Render, free tier)

- Frontend: https://dinedash-frontend-1vt0.onrender.com
- Gateway/core: https://dinedash-pwz4.onrender.com
- Orders: https://dinedash-orders.onrender.com
- Booking: https://dinedash-booking.onrender.com
- Delivery: https://dinedash-delivery.onrender.com

Free instances sleep when idle; open each URL about a minute before a demo.
