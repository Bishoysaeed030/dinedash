// Usage (both services running):  node scripts/seed.js
// Signs a short-lived admin JWT with JWT_SECRET and creates sample restaurants + menu items over HTTP.
require('dotenv/config');
const jwt = require('jsonwebtoken');

const RESTAURANT_API = process.env.RESTAURANT_API || 'http://localhost:3001';
const MENU_API = process.env.MENU_API || 'http://localhost:3002';
const token = jwt.sign({ sub: 'seed', role: 'admin' }, process.env.JWT_SECRET, { expiresIn: '10m' });
const headers = { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` };

const data = [
  { name: 'Nile Grill House', cuisine: 'Egyptian Grill', address: '12 Corniche St, Giza', openingHours: '12:00-00:00', menu: [
    ['Mixed Grill Platter', 'Mains', 220, 'Kofta, kebab and chicken'], ['Grilled Chicken', 'Mains', 150, 'Half chicken with rice'],
    ['Baba Ghanoush', 'Starters', 45, ''], ['Umm Ali', 'Desserts', 55, 'Warm milk pudding'] ] },
  { name: 'Cairo Koshary Corner', cuisine: 'Egyptian Street Food', address: '5 Tahrir Sq, Cairo', openingHours: '09:00-23:00', menu: [
    ['Koshary Regular', 'Mains', 40, 'Rice, lentils, pasta, tomato sauce'], ['Koshary Large', 'Mains', 60, ''],
    ['Rice Pudding', 'Desserts', 25, ''], ['Lemon Mint', 'Drinks', 20, ''] ] },
  { name: 'Bella Napoli Pizzeria', cuisine: 'Italian', address: '33 Road 9, Maadi', openingHours: '11:00-01:00', menu: [
    ['Margherita', 'Pizza', 130, 'Tomato, mozzarella, basil'], ['Pepperoni', 'Pizza', 160, ''],
    ['Fettuccine Alfredo', 'Pasta', 145, ''], ['Tiramisu', 'Desserts', 70, ''] ] },
  { name: 'Sakura Sushi Bar', cuisine: 'Japanese', address: '8 Mohandessin St, Giza', openingHours: '13:00-23:30', menu: [
    ['Salmon Nigiri (4 pcs)', 'Sushi', 180, ''], ['California Roll (8 pcs)', 'Sushi', 165, ''],
    ['Miso Soup', 'Starters', 40, ''], ['Green Tea', 'Drinks', 25, ''] ] },
];

async function post(url, body) {
  const res = await fetch(url, { method: 'POST', headers, body: JSON.stringify(body) });
  const json = await res.json();
  if (!res.ok) throw new Error(`${url}: ${JSON.stringify(json)}`);
  return json.data;
}

(async () => {
  const existing = (await (await fetch(`${RESTAURANT_API}/restaurants`)).json()).data;
  if (existing.length) return console.log(`Already ${existing.length} restaurants, skipping seed.`);
  for (const { menu, ...r } of data) {
    const created = await post(`${RESTAURANT_API}/restaurants`, r);
    for (const [name, category, price, description] of menu) {
      await post(`${MENU_API}/menu-items`, { restaurantId: created._id, name, category, price, ...(description && { description }) });
    }
    console.log(`Seeded ${r.name} (${menu.length} items)`);
  }
})().catch((e) => { console.error(e.message); process.exit(1); });
