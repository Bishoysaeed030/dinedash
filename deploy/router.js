// Tiny dependency-free path router used inside multi-service containers.
// ROUTES="/cart=3003,/orders=3004,/api=3011" -> forwards by longest matching path prefix to 127.0.0.1:<port>.
// Streams responses (SSE / long polling) and forwards WebSocket upgrades.
const http = require('http');
const net = require('net');

const routes = (process.env.ROUTES || '')
  .split(',').map((s) => s.trim()).filter(Boolean)
  .map((s) => { const [prefix, port] = s.split('='); return { prefix, port: Number(port) }; })
  .sort((a, b) => b.prefix.length - a.prefix.length);
const find = (url) => routes.find((r) => url === r.prefix || url.startsWith(r.prefix + '/') || url.startsWith(r.prefix + '?'));
const port = Number(process.env.PORT || 8080);

const cors = (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', req.headers.origin || '*');
  res.setHeader('Access-Control-Allow-Headers', req.headers['access-control-request-headers'] || '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,PATCH,DELETE,OPTIONS');
};

const server = http.createServer((req, res) => {
  if (req.url === '/health') { res.setHeader('Content-Type', 'application/json'); return res.end('{"service":"bundle-router","status":"ok"}'); }
  const r = find(req.url);
  if (!r) { res.statusCode = 404; return res.end('No route'); }
  const up = http.request({ host: '127.0.0.1', port: r.port, method: req.method, path: req.url, headers: req.headers }, (ur) => {
    res.writeHead(ur.statusCode, ur.headers);
    ur.pipe(res);
  });
  up.on('error', () => { if (!res.headersSent) { res.statusCode = 502; res.end('Bad gateway'); } else res.end(); });
  req.pipe(up);
});

server.on('upgrade', (req, socket, head) => {
  const r = find(req.url);
  if (!r) return socket.destroy();
  const up = net.connect(r.port, '127.0.0.1', () => {
    up.write(`${req.method} ${req.url} HTTP/1.1\r\n` + Object.entries(req.headers).map(([k, v]) => `${k}: ${v}`).join('\r\n') + '\r\n\r\n');
    if (head && head.length) up.write(head);
    socket.pipe(up).pipe(socket);
  });
  up.on('error', () => socket.destroy());
  socket.on('error', () => up.destroy());
});

server.listen(port, () => console.log(`bundle-router on ${port}:`, routes.map((r) => `${r.prefix}->${r.port}`).join(' ')));
