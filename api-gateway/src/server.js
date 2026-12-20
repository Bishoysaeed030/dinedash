require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { createProxyMiddleware } = require('http-proxy-middleware');

const app = express();
app.disable('x-powered-by');
app.use(cors({ origin: true, credentials: true }));
app.get('/health', (_req, res) => res.json({ service: 'dinedash-api-gateway', status: 'ok' }));

const env = (name, fallback) => process.env[name] || fallback;
const targets = {
  restaurant: env('RESTAURANT_SERVICE_URL', 'http://127.0.0.1:3001'),
  menu: env('MENU_SERVICE_URL', 'http://127.0.0.1:3002'),
  cart: env('CART_SERVICE_URL', 'http://127.0.0.1:3003'),
  order: env('ORDER_SERVICE_URL', 'http://127.0.0.1:3004'),
  reservation: env('RESERVATION_SERVICE_URL', 'http://127.0.0.1:3006'),
  table: env('TABLE_SERVICE_URL', 'http://127.0.0.1:3007'),
  delivery: env('DELIVERY_SERVICE_URL', 'http://127.0.0.1:3008'),
  driver: env('DRIVER_SERVICE_URL', 'http://127.0.0.1:3009'),
  review: env('REVIEW_SERVICE_URL', 'http://127.0.0.1:3010'),
  promotion: env('PROMOTION_SERVICE_URL', 'http://127.0.0.1:3011'),
  auth: env('AUTH_SERVICE_URL', 'http://127.0.0.1:4012'),
};

const routes = [
  // Member 5 services already use Nest's global /api prefix; preserve it upstream.
  { prefix: '/api/review/webhooks', target: targets.review, rewrite: p => p.replace('/api/review/webhooks', '/api/webhooks') },
  { prefix: '/api/promotion/webhooks', target: targets.promotion, rewrite: p => p.replace('/api/promotion/webhooks', '/api/webhooks') },
  { prefix: '/api/review/admin/webhooks', target: targets.review, rewrite: p => p.replace('/api/review/admin/webhooks', '/api/admin/webhooks') },
  { prefix: '/api/promotion/admin/webhooks', target: targets.promotion, rewrite: p => p.replace('/api/promotion/admin/webhooks', '/api/admin/webhooks') },

  { prefix: '/socket.io', target: targets.order, rewrite: p => p },
  { prefix: '/api/auth', target: targets.auth, rewrite: p => p.replace(/^\/api/, '') },

  // Restaurant menu endpoints must be routed before the restaurant catch-all.
  { prefix: '/api/restaurants', target: targets.menu, when: p => /\/menu(?:\/|$)/.test(p), rewrite: p => p.replace(/^\/api/, '') },
  { prefix: '/api/menu-items', target: targets.menu, rewrite: p => p.replace(/^\/api/, '') },
  { prefix: '/api/restaurants', target: targets.restaurant, rewrite: p => p.replace(/^\/api/, '') },

  { prefix: '/api/reservations', target: targets.reservation, rewrite: p => p.replace(/^\/api/, '') },
  { prefix: '/api/tables', target: targets.table, rewrite: p => p.replace(/^\/api/, '') },
  { prefix: '/api/cart', target: targets.cart, rewrite: p => p.replace(/^\/api/, '') },
  { prefix: '/api/orders', target: targets.order, rewrite: p => p.replace(/^\/api/, '') },
  { prefix: '/api/deliveries', target: targets.delivery, rewrite: p => p.replace(/^\/api/, '') },
  { prefix: '/api/drivers', target: targets.driver, rewrite: p => p.replace(/^\/api/, '') },

  { prefix: '/api/reviews', target: targets.review, rewrite: p => p },
  { prefix: '/api/admin/reviews', target: targets.review, rewrite: p => p },
  { prefix: '/api/promotions', target: targets.promotion, rewrite: p => p },
  { prefix: '/api/coupons', target: targets.promotion, rewrite: p => p },
  { prefix: '/api/admin/redemptions', target: targets.promotion, rewrite: p => p },
];

// One proxy per upstream service. WebSocket upgrades are NOT auto-subscribed here:
// if every proxy subscribed itself (ws: true), they would all answer the same
// upgrade request and corrupt the frames ("Invalid frame header").
const proxyByTarget = new Map();
for (const route of routes) {
  if (!proxyByTarget.has(route.target)) {
    proxyByTarget.set(route.target, createProxyMiddleware({
      target: route.target,
      changeOrigin: true,
      xfwd: true,
      on: {
        error(err, _req, res) {
          if (res && !res.headersSent && typeof res.writeHead === 'function') {
            res.writeHead(502, { 'content-type': 'application/json' });
            res.end(JSON.stringify({ message: 'Upstream service unavailable', detail: err.message }));
          }
        },
      },
    }));
  }
}

app.use((req, res, next) => {
  const originalUrl = req.url;
  const path = originalUrl.split('?')[0];
  const route = routes.find(r => path.startsWith(r.prefix) && (!r.when || r.when(path)));
  if (!route) return res.status(404).json({ message: `No API route for ${path}` });
  req.url = route.rewrite(originalUrl);
  return proxyByTarget.get(route.target)(req, res, next);
});

const port = Number(process.env.PORT || 4000);
const server = app.listen(port, '0.0.0.0', () => {
  console.log(`DineDash API Gateway listening on http://localhost:${port}`);
});

// Socket.IO (order status updates): only the order-service proxy handles /socket.io upgrades.
const orderProxy = proxyByTarget.get(targets.order);
server.on('upgrade', (req, socket, head) => {
  if (req.url.startsWith('/socket.io')) {
    orderProxy.upgrade(req, socket, head);
  } else {
    socket.destroy();
  }
});