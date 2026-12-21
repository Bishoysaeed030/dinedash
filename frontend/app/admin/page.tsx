'use client';
import { FormEvent, Fragment, useCallback, useEffect, useState } from 'react';
import { MENU_API, MenuItem, RESTAURANT_API, Restaurant, errorMessage } from '../../lib/api';

const clean = (o: Record<string, any>) => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== '' && v != null));

export default function AdminPage() {
  const [token, setToken] = useState('');
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [msg, setMsg] = useState<{ text: string; ok: boolean } | null>(null);
  const [editing, setEditing] = useState<string | null>(null);
  const [menuFor, setMenuFor] = useState('');
  const [items, setItems] = useState<MenuItem[]>([]);
  const [editItem, setEditItem] = useState<string | null>(null);

  useEffect(() => setToken(localStorage.getItem('dinedash_token') || sessionStorage.getItem('dd_token') || ''), []);

  const load = useCallback(async () => {
    const res = await fetch(`${RESTAURANT_API}/restaurants`, { cache: 'no-store' });
    setRestaurants((await res.json()).data || []);
  }, []);
  useEffect(() => { load().catch(() => setMsg({ text: 'Could not load restaurants', ok: false })); }, [load]);

  const loadMenu = useCallback(async (id: string) => {
    if (!id) return setItems([]);
    const res = await fetch(`${MENU_API}/restaurants/${id}/menu`, { cache: 'no-store' });
    const j = await res.json();
    setItems(j.data || []);
  }, []);
  useEffect(() => { loadMenu(menuFor).catch(() => setItems([])); }, [menuFor, loadMenu]);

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
    try { await action(); setMsg({ text: success, ok: true }); await load(); await loadMenu(menuFor); }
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

  const saveRestaurant = (e: FormEvent<HTMLFormElement>, id: string) => {
    const { data } = form(e);
    run(() => call(`${RESTAURANT_API}/restaurants/${id}`, 'PATCH', clean(data)), 'Restaurant updated').then(() => setEditing(null));
  };
  const saveItem = (e: FormEvent<HTMLFormElement>, id: string) => {
    const { data } = form(e);
    const body = clean({ ...data, price: data.price === '' ? undefined : Number(data.price) });
    run(() => call(`${MENU_API}/menu-items/${id}`, 'PATCH', { ...body, isAvailable: data.isAvailable === 'on' }), 'Menu item updated').then(() => setEditItem(null));
  };

  return (
    <>
      <h1>Admin <span className="tag">CSR</span></h1>
      <p><a href="/admin/operations">Manage orders, deliveries, reservations and tables &rarr;</a></p>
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
              <Fragment key={r._id}>
              <tr>
                <td>{r.name}</td><td>{r.cuisine}</td>
                <td><span className={`badge ${r.isOpen ? 'open' : 'closed'}`}>{r.isOpen ? 'Open' : 'Closed'}</span></td>
                <td>
                  <button className="secondary small" onClick={() => setEditing(editing === r._id ? null : r._id)}>{editing === r._id ? 'Close editor' : 'Edit'}</button>{' '}
                  <button className="secondary small" onClick={() => run(() => call(`${RESTAURANT_API}/restaurants/${r._id}`, 'PATCH', { isOpen: !r.isOpen }), 'Status updated')}>
                    {r.isOpen ? 'Close' : 'Open'}
                  </button>{' '}
                  <button className="danger small" onClick={() => confirm(`Delete ${r.name}?`) && run(() => call(`${RESTAURANT_API}/restaurants/${r._id}`, 'DELETE'), 'Restaurant deleted')}>
                    Delete
                  </button>
                </td>
              </tr>
              {editing === r._id && (
                <tr>
                  <td colSpan={4}>
                    <form className="form" onSubmit={(e) => saveRestaurant(e, r._id)}>
                      <input name="name" defaultValue={r.name} placeholder="Name" required />
                      <input name="cuisine" defaultValue={r.cuisine} placeholder="Cuisine" required />
                      <input name="address" defaultValue={r.address} placeholder="Address" required />
                      <input name="openingHours" defaultValue={r.openingHours} placeholder="Hours" />
                      <input name="phone" defaultValue={r.phone} placeholder="Phone" />
                      <input name="imageUrl" defaultValue={r.imageUrl} placeholder="Image URL" />
                      <button type="submit">Save changes</button>
                    </form>
                  </td>
                </tr>
              )}
              </Fragment>
            ))}
          </tbody>
        </table>
      </div>

      <div className="panel">
        <h3>Edit or remove menu items</h3>
        <select value={menuFor} onChange={(e) => { setMenuFor(e.target.value); setEditItem(null); }}>
          <option value="">Choose a restaurant...</option>
          {restaurants.map((r) => <option key={r._id} value={r._id}>{r.name}</option>)}
        </select>
        {menuFor && items.length === 0 && <p className="muted">This restaurant has no menu items yet.</p>}
        {items.length > 0 && (
          <table>
            <thead><tr><th>Dish</th><th>Category</th><th>Price</th><th>Available</th><th /></tr></thead>
            <tbody>
              {items.map((m) => (
                <Fragment key={m._id}>
                  <tr>
                    <td>{m.name}</td><td>{m.category}</td><td>{m.price} EGP</td>
                    <td><span className={`badge ${m.isAvailable ? 'open' : 'closed'}`}>{m.isAvailable ? 'Yes' : 'No'}</span></td>
                    <td>
                      <button className="secondary small" onClick={() => setEditItem(editItem === m._id ? null : m._id)}>{editItem === m._id ? 'Close editor' : 'Edit'}</button>{' '}
                      <button className="danger small" onClick={() => confirm(`Delete ${m.name}?`) && run(() => call(`${MENU_API}/menu-items/${m._id}`, 'DELETE'), 'Menu item deleted')}>Delete</button>
                    </td>
                  </tr>
                  {editItem === m._id && (
                    <tr>
                      <td colSpan={5}>
                        <form className="form" onSubmit={(e) => saveItem(e, m._id)}>
                          <input name="name" defaultValue={m.name} placeholder="Dish name" required />
                          <input name="category" defaultValue={m.category} placeholder="Category" required />
                          <input name="price" type="number" min="0" step="0.5" defaultValue={m.price} placeholder="Price" required />
                          <input name="description" defaultValue={m.description} placeholder="Description" />
                          <label className="small"><input type="checkbox" name="isAvailable" defaultChecked={m.isAvailable} /> Available</label>
                          <button type="submit">Save changes</button>
                        </form>
                      </td>
                    </tr>
                  )}
                </Fragment>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </>
  );
}
