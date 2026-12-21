'use client';
import { FormEvent, useCallback, useEffect, useState } from 'react';
import { Restaurant } from '../../../lib/api';
import { adminCall, asList, isAdminUser } from '../../../lib/admin';

type Tab = 'orders' | 'deliveries' | 'reservations' | 'tables';
const TABS: { id: Tab; label: string }[] = [
  { id: 'orders', label: 'Orders' },
  { id: 'deliveries', label: 'Deliveries' },
  { id: 'reservations', label: 'Reservations' },
  { id: 'tables', label: 'Tables' },
];

const ORDER_NEXT: Record<string, string[]> = {
  pending: ['confirmed', 'cancelled'],
  confirmed: ['preparing', 'cancelled'],
  preparing: ['ready', 'cancelled'],
  ready: ['cancelled'],
};
const DELIVERY_NEXT: Record<string, string> = { assigned: 'picked_up', picked_up: 'on_the_way', on_the_way: 'delivered' };
const RESERVATION_STATUSES = ['pending', 'confirmed', 'seated', 'cancelled'];
const short = (id?: string) => (id ? id.slice(-6) : '-');
const money = (n?: number) => (typeof n === 'number' ? `${n} EGP` : '-');

export default function AdminOperations() {
  const [tab, setTab] = useState<Tab>('orders');
  const [allowed, setAllowed] = useState<boolean | null>(null);
  const [msg, setMsg] = useState<{ text: string; ok: boolean } | null>(null);
  const [orders, setOrders] = useState<any[]>([]);
  const [deliveries, setDeliveries] = useState<any[]>([]);
  const [drivers, setDrivers] = useState<any[]>([]);
  const [reservations, setReservations] = useState<any[]>([]);
  const [tables, setTables] = useState<any[]>([]);
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => setAllowed(isAdminUser()), []);

  const load = useCallback(async (which: Tab) => {
    setLoading(true);
    try {
      if (which === 'orders') setOrders(asList(await adminCall('/orders')));
      if (which === 'deliveries') {
        const [d, dr] = await Promise.all([adminCall('/deliveries'), adminCall('/drivers')]);
        setDeliveries(asList(d));
        setDrivers(asList(dr));
      }
      if (which === 'reservations') setReservations(asList(await adminCall('/reservations?limit=100')));
      if (which === 'tables') {
        const [t, r] = await Promise.all([adminCall('/tables'), adminCall('/restaurants')]);
        setTables(asList(t));
        setRestaurants(asList(r));
      }
    } catch (e: any) {
      setMsg({ text: e.message, ok: false });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (allowed) load(tab);
  }, [allowed, tab, load]);

  async function act(action: () => Promise<unknown>, success: string) {
    try {
      await action();
      setMsg({ text: success, ok: true });
    } catch (e: any) {
      setMsg({ text: e.message, ok: false });
    }
    await load(tab);
  }

  const addTable = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const el = e.currentTarget;
    const d = Object.fromEntries(new FormData(el)) as Record<string, string>;
    act(
      () => adminCall('/tables', 'POST', { restaurantId: d.restaurantId, tableNumber: Number(d.tableNumber), capacity: Number(d.capacity), location: d.location }),
      'Table created',
    ).then(() => el.reset());
  };

  if (allowed === null) return <p className="muted">Checking access...</p>;
  if (!allowed) {
    return (
      <div className="panel">
        <h3>Admin only</h3>
        <p className="muted">Sign in with an admin account to manage orders, deliveries, reservations and tables.</p>
        <a href="/login">Go to login</a>
      </div>
    );
  }

  return (
    <>
      <h1>Admin operations <span className="tag">CSR</span></h1>
      <p className="muted small">Confirm orders, run deliveries, manage reservations and tables. Changes are sent to the services through the API gateway.</p>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', margin: '12px 0' }}>
        {TABS.map((t) => (
          <button key={t.id} className={tab === t.id ? '' : 'secondary'} onClick={() => { setMsg(null); setTab(t.id); }}>{t.label}</button>
        ))}
        <button className="secondary" onClick={() => load(tab)}>{loading ? 'Loading...' : 'Refresh'}</button>
      </div>
      {msg && <p className={msg.ok ? 'ok' : 'error'}>{msg.text}</p>}

      {tab === 'orders' && (
        <div className="panel">
          <h3>Orders ({orders.length})</h3>
          {orders.length === 0 && <p className="muted">No orders yet.</p>}
          <table>
            <thead><tr><th>Order</th><th>Customer</th><th>Address</th><th>Total</th><th>Status</th><th>Actions</th></tr></thead>
            <tbody>
              {orders.map((o) => (
                <tr key={o._id}>
                  <td>#{short(o._id)}</td>
                  <td>{o.customerName || short(o.userId)}</td>
                  <td>{o.deliveryAddress}</td>
                  <td>{money(o.totalPrice)}</td>
                  <td><span className="badge">{o.status}</span></td>
                  <td>
                    {(ORDER_NEXT[o.status] || []).map((s) => (
                      <button
                        key={s}
                        className={s === 'cancelled' ? 'danger small' : 'secondary small'}
                        onClick={() => act(() => adminCall(`/orders/${o._id}/status`, 'PATCH', { status: s }), `Order #${short(o._id)} is now ${s}`)}
                      >
                        {s === 'cancelled' ? 'Cancel' : `Mark ${s}`}
                      </button>
                    ))}{' '}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'deliveries' && (
        <div className="panel">
          <h3>Deliveries ({deliveries.length})</h3>
          <p className="muted small">Confirmed orders create a delivery automatically. Assign a driver, then move it along. The order completes when the delivery is delivered.</p>
          {deliveries.length === 0 && <p className="muted">No deliveries yet. Confirm an order first.</p>}
          <table>
            <thead><tr><th>Delivery</th><th>Order</th><th>Customer</th><th>Status</th><th>Driver</th><th>Actions</th></tr></thead>
            <tbody>
              {deliveries.map((d) => {
                const driver = drivers.find((x) => x._id === d.driverId);
                const next = DELIVERY_NEXT[d.status];
                return (
                  <tr key={d._id}>
                    <td>#{short(d._id)}</td>
                    <td>#{short(d.orderId)}</td>
                    <td>{d.customerName}</td>
                    <td><span className="badge">{d.status}</span></td>
                    <td>{driver ? driver.name : d.driverId ? short(d.driverId) : '-'}</td>
                    <td>
                      {d.status === 'pending' && (
                        <select defaultValue="" onChange={(e) => e.target.value && act(() => adminCall(`/deliveries/${d._id}/assign-driver`, 'PATCH', { driverId: e.target.value }), 'Driver assigned')}>
                          <option value="" disabled>Assign driver...</option>
                          {drivers.filter((x) => x.isAvailable !== false).map((x) => <option key={x._id} value={x._id}>{x.name}</option>)}
                        </select>
                      )}
                      {next && (
                        <button className="secondary small" onClick={() => act(() => adminCall(`/deliveries/${d._id}/status`, 'PATCH', { status: next }), `Delivery is now ${next}`)}>
                          Mark {next.replace(/_/g, ' ')}
                        </button>
                      )}{' '}
                      {!['delivered', 'cancelled'].includes(d.status) && (
                        <button className="danger small" onClick={() => confirm('Cancel this delivery?') && act(() => adminCall(`/deliveries/${d._id}/cancel`, 'PATCH', {}), 'Delivery cancelled')}>Cancel</button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {drivers.length === 0 && <p className="muted small">No drivers yet. Add drivers from the Drivers page.</p>}
        </div>
      )}

      {tab === 'reservations' && (
        <div className="panel">
          <h3>Reservations ({reservations.length})</h3>
          {reservations.length === 0 && <p className="muted">No reservations yet.</p>}
          <table>
            <thead><tr><th>Guest</th><th>Date</th><th>Time</th><th>Party</th><th>Table</th><th>Status</th><th /></tr></thead>
            <tbody>
              {reservations.map((r) => (
                <tr key={r._id}>
                  <td>{r.customerName}<br /><span className="muted small">{r.customerPhone}</span></td>
                  <td>{r.date}</td><td>{r.time}</td><td>{r.partySize}</td><td>{short(r.tableId)}</td>
                  <td>
                    <select value={r.status} onChange={(e) => act(() => adminCall(`/reservations/${r._id}/status`, 'PATCH', { status: e.target.value }), 'Reservation updated')}>
                      {RESERVATION_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </td>
                  <td><button className="danger small" onClick={() => confirm('Delete this reservation?') && act(() => adminCall(`/reservations/${r._id}`, 'DELETE'), 'Reservation deleted')}>Delete</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'tables' && (
        <>
          <div className="panel">
            <h3>Add table</h3>
            <form className="form" onSubmit={addTable}>
              <select name="restaurantId" required defaultValue="">
                <option value="" disabled>Restaurant...</option>
                {restaurants.map((r) => <option key={r._id} value={r._id}>{r.name}</option>)}
              </select>
              <input name="tableNumber" type="number" min="1" max="500" placeholder="Table number (1-500)" required />
              <input name="capacity" type="number" min="1" max="50" placeholder="Seats" required />
              <input name="location" placeholder="Location (indoor, patio...)" required />
              <button type="submit">Create</button>
            </form>
          </div>
          <div className="panel">
            <h3>Tables ({tables.length})</h3>
            <table>
              <thead><tr><th>#</th><th>Restaurant</th><th>Seats</th><th>Location</th><th>Status</th><th /></tr></thead>
              <tbody>
                {tables.map((t) => (
                  <tr key={t._id}>
                    <td>{t.tableNumber}</td>
                    <td>{restaurants.find((r) => r._id === t.restaurantId)?.name || short(t.restaurantId)}</td>
                    <td>{t.capacity}</td><td>{t.location}</td>
                    <td><span className="badge">{t.status}</span></td>
                    <td><button className="danger small" onClick={() => confirm(`Delete table ${t.tableNumber}?`) && act(() => adminCall(`/tables/${t._id}`, 'DELETE'), 'Table deleted')}>Delete</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </>
  );
}
