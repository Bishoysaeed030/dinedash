'use client';
import { FormEvent, useCallback, useEffect, useState } from 'react';
import { MENU_API, RESTAURANT_API, Restaurant, errorMessage } from '../../lib/api';

const clean = (o: Record<string, any>) => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== '' && v != null));

export default function AdminPage() {
  const [token, setToken] = useState('');
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [msg, setMsg] = useState<{ text: string; ok: boolean } | null>(null);

  useEffect(() => setToken(localStorage.getItem('dinedash_token') || sessionStorage.getItem('dd_token') || ''), []);

  const load = useCallback(async () => {
    const res = await fetch(`${RESTAURANT_API}/restaurants`, { cache: 'no-store' });
    setRestaurants((await res.json()).data || []);
  }, []);
  useEffect(() => { load().catch(() => setMsg({ text: 'Could not load restaurants', ok: false })); }, [load]);

  async function call(url: string, method: string, body?: unknown) {
    const res = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: body ? JSON.stringify(body) : undefined,
    });
    const json = await res.json();
    if (!res.ok) throw new Error(errorMessage(json));
    return json.data;
  }

  async function run(action: () => Promise<unknown>, success: string) {
    try { await action(); setMsg({ text: success, ok: true }); await load(); }
    catch (e: any) { setMsg({ text: e.message, ok: false }); }
  }

  const form = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    return { data: Object.fromEntries(new FormData(e.currentTarget)) as Record<string, any>, el: e.currentTarget };
  };

  const addRestaurant = (e: FormEvent<HTMLFormElement>) => {
    const { data, el } = form(e);
    run(() => call(`${RESTAURANT_API}/restaurants`, 'POST', clean(data)), 'Restaurant created').then(() => el.reset());
  };
  const addItem = (e: FormEvent<HTMLFormElement>) => {
    const { data, el } = form(e);
    run(() => call(`${MENU_API}/menu-items`, 'POST', clean({ ...data, price: Number(data.price) })), 'Menu item created').then(() => el.reset());
  };

  return (
    <>
      <h1>Admin <span className="tag">CSR</span></h1>
      <div className="panel">
        <h3>Admin access</h3>
        <p className="muted small">{token ? 'Using the token from your login. You can replace it below.' : 'Log in as an admin, or paste a JWT with role "admin".'}</p>
        <input style={{ width: '100%' }} value={token} placeholder="eyJhbGciOi..."
          onChange={(e) => { setToken(e.target.value); sessionStorage.setItem('dd_token', e.target.value); }} />
      </div>
      {msg && <p className={msg.ok ? 'ok' : 'error'}>{msg.text}</p>}

      <div className="panel">
        <h3>Add restaurant</h3>
        <form className="form" onSubmit={addRestaurant}>
          <input name="name" placeholder="Name" required />
          <input name="cuisine" placeholder="Cuisine" required />
          <input name="address" placeholder="Address" required />
          <input name="openingHours" placeholder="Hours (09:00-23:00)" />
          <input name="phone" placeholder="Phone" />
          <input name="imageUrl" placeholder="Image URL" />
          <button type="submit">Create</button>
        </form>
      </div>

      <div className="panel">
        <h3>Add menu item</h3>
        <form className="form" onSubmit={addItem}>
          <select name="restaurantId" required defaultValue="">
            <option value="" disabled>Restaurant...</option>
            {restaurants.map((r) => <option key={r._id} value={r._id}>{r.name}</option>)}
          </select>
          <input name="name" placeholder="Dish name" required />
          <input name="category" placeholder="Category" required />
          <input name="price" type="number" min="0" step="0.5" placeholder="Price" required />
          <input name="description" placeholder="Description" />
          <button type="submit">Add</button>
        </form>
      </div>

      <div className="panel">
        <h3>Restaurants</h3>
        <table>
          <thead><tr><th>Name</th><th>Cuisine</th><th>Status</th><th /></tr></thead>
          <tbody>
            {restaurants.map((r) => (
              <tr key={r._id}>
                <td>{r.name}</td><td>{r.cuisine}</td>
                <td><span className={`badge ${r.isOpen ? 'open' : 'closed'}`}>{r.isOpen ? 'Open' : 'Closed'}</span></td>
                <td>
                  <button className="secondary small" onClick={() => run(() => call(`${RESTAURANT_API}/restaurants/${r._id}`, 'PATCH', { isOpen: !r.isOpen }), 'Status updated')}>
                    {r.isOpen ? 'Close' : 'Open'}
                  </button>{' '}
                  <button className="danger small" onClick={() => confirm(`Delete ${r.name}?`) && run(() => call(`${RESTAURANT_API}/restaurants/${r._id}`, 'DELETE'), 'Restaurant deleted')}>
                    Delete
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
