/**
 * seed-tables.js - adds tables to every existing restaurant.
 *
 * Run (from the DineDash-Integrated root folder):
 *     node seed-tables.js
 *
 * Requires: MongoDB, api-gateway (4000), restaurant-service and table-service running.
 * Safe to run more than once: tables that already exist are skipped.
 */
const fs = require('fs');
const path = require('path');
const { createRequire } = require('module');

const ROOT = __dirname;
const GATEWAY = process.env.GATEWAY_URL || 'http://localhost:4000/api';

// 1) JWT_SECRET from table-service/.env (must match the other services)
function readEnv(file) {
  const out = {};
  if (!fs.existsSync(file)) return out;
  for (const line of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/);
    if (m) out[m[1]] = m[2].replace(/^["']|["']$/g, '');
  }
  return out;
}
const tableDir = path.join(ROOT, 'services', 'table-service');
const secret =
  process.env.JWT_SECRET || readEnv(path.join(tableDir, '.env')).JWT_SECRET;
if (!secret) {
  console.error('JWT_SECRET not found. Make sure services/table-service/.env exists.');
  process.exit(1);
}

// 2) Admin token (jsonwebtoken comes from table-service's node_modules)
let jwt;
try {
  jwt = createRequire(path.join(tableDir, 'package.json'))('jsonwebtoken');
} catch {
  console.error('Run first: cd services/table-service && npm install');
  process.exit(1);
}
const token = jwt.sign(
  { sub: 'seed-admin', email: 'admin@dinedash.local', role: 'admin' },
  secret,
  { expiresIn: '1h' },
);

// 3) Table layout created for each restaurant
const LAYOUT = [
  { tableNumber: 1, capacity: 2, location: 'indoor' },
  { tableNumber: 2, capacity: 2, location: 'window' },
  { tableNumber: 3, capacity: 4, location: 'indoor' },
  { tableNumber: 4, capacity: 4, location: 'outdoor' },
  { tableNumber: 5, capacity: 6, location: 'indoor' },
  { tableNumber: 6, capacity: 8, location: 'rooftop' },
];

const list = (d) => (Array.isArray(d) ? d : d.data || d.items || []);

async function main() {
  const res = await fetch(`${GATEWAY}/restaurants`);
  if (!res.ok) throw new Error(`restaurants answered ${res.status}`);
  const restaurants = list(await res.json());
  if (!restaurants.length) {
    console.log('No restaurants found. Run the restaurant-service seed first.');
    return;
  }

  let created = 0, skipped = 0, failed = 0;
  for (const r of restaurants) {
    const id = r._id || r.id;
    const existingRes = await fetch(`${GATEWAY}/tables?restaurantId=${id}&limit=100`);
    const existing = existingRes.ok ? list(await existingRes.json()) : [];
    const have = new Set(existing.map((t) => t.tableNumber));
    console.log(`\n${r.name} (${id})`);

    for (const t of LAYOUT) {
      if (have.has(t.tableNumber)) { skipped++; console.log(`  - Table ${t.tableNumber} already exists, skipped`); continue; }
      const resp = await fetch(`${GATEWAY}/tables`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ restaurantId: id, ...t }),
      });
      if (resp.ok) { created++; console.log(`  OK Table ${t.tableNumber} (${t.capacity} seats, ${t.location})`); }
      else { failed++; console.log(`  FAIL Table ${t.tableNumber}: ${resp.status} ${await resp.text()}`); }
    }
  }
  console.log(`\nDone: ${created} created, ${skipped} skipped, ${failed} failed.`);
}

main().catch((e) => {
  console.error('Error:', e.message);
  console.error('Make sure the api-gateway and the services are running.');
  process.exit(1);
});
