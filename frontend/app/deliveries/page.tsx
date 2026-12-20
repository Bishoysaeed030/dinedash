import { cookies } from 'next/headers';
import { DELIVERY_API, type Delivery } from '@/lib/delivery-api';

// SSR: rendered on every request so the admin always sees fresh data.
export const dynamic = 'force-dynamic';

async function getDeliveries(): Promise<{ items: Delivery[]; error?: string }> {
  try {
    const token = (await cookies()).get('dinedash_token')?.value || process.env.ADMIN_API_TOKEN;
    const res = await fetch(`${DELIVERY_API}/deliveries`, {
      cache: 'no-store',
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    if (!res.ok) return { items: [], error: `Delivery Service answered ${res.status}` };
    return { items: await res.json() };
  } catch {
    return { items: [], error: 'Delivery Service is not reachable' };
  }
}

export default async function DeliveriesPage() {
  const { items, error } = await getDeliveries();
  return (
    <>
      <h1>Deliveries <span className="tag">SSR</span></h1>
      <p className="sub">Every delivery in the system, rendered on the server for each request so it is always current.</p>
      {error && <div className="note" style={{ margin: '16px 0' }}>{error}</div>}
      <table>
        <thead>
          <tr><th>Order</th><th>Customer</th><th>Address</th><th>Status</th><th>Driver</th></tr>
        </thead>
        <tbody>
          {items.map((d) => (
            <tr key={d._id}>
              <td>{d.orderId}</td>
              <td>{d.customerName}</td>
              <td>{d.deliveryAddress}</td>
              <td><span className="badge">{d.status}</span></td>
              <td>{d.driverId ?? '-'}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {!error && items.length === 0 && <p className="muted" style={{ marginTop: 16 }}>No deliveries yet.</p>}
    </>
  );
}
