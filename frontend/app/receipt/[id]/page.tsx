import Link from 'next/link';
import { cookies } from 'next/headers';
import { ORDER_API, Order } from '../../../lib/order-api';

// SSR (Member 3, ordering): the receipt is rendered on the server for every request,
// using the visitor's own token from the cookie, and is never cached.
export const dynamic = 'force-dynamic';

async function getOrder(id: string): Promise<{ order?: Order; error?: string }> {
  try {
    const token = (await cookies()).get('dinedash_token')?.value;
    if (!token) return { error: 'Log in to view this receipt.' };
    const res = await fetch(`${process.env.API_URL ?? ORDER_API}/orders/${id}`, {
      cache: 'no-store',
      headers: { Authorization: `Bearer ${decodeURIComponent(token)}` },
    });
    if (res.status === 404 || res.status === 400) return { error: 'We could not find this order.' };
    if (!res.ok) return { error: `The Order Service answered ${res.status}.` };
    return { order: await res.json() };
  } catch {
    return { error: 'The Order Service is not reachable right now.' };
  }
}

export default async function ReceiptPage({ params }: { params: { id: string } }) {
  const { order, error } = await getOrder(params.id);

  if (!order) {
    return (
      <div className="container">
        <h1>Receipt <span className="tag">SSR</span></h1>
        <div className="note">{error}</div>
        <p style={{ marginTop: 18 }}><Link href="/orders">Back to my orders</Link></p>
      </div>
    );
  }

  return (
    <div className="container">
      <div className="row">
        <h1>Receipt <span className="tag">SSR</span></h1>
        <span className="status-badge">{order.status.toUpperCase()}</span>
      </div>
      <section className="section-card">
        <p className="muted small">ORDER</p>
        <h2 style={{ marginBottom: 4 }}>#{order._id.slice(-6).toUpperCase()}</h2>
        <p className="muted small">{new Date(order.createdAt).toLocaleString()}</p>
        <p style={{ marginTop: 14 }}><strong>Delivery to:</strong> {order.deliveryAddress}</p>
        <table style={{ marginTop: 14 }}>
          <thead><tr><th>Item</th><th>Qty</th><th>Unit</th><th>Line total</th></tr></thead>
          <tbody>
            {order.items.map((item) => (
              <tr key={item.menuItemId}>
                <td>{item.name}</td>
                <td>{item.quantity}</td>
                <td>{item.unitPrice.toFixed(2)} EGP</td>
                <td>{(item.unitPrice * item.quantity).toFixed(2)} EGP</td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="row" style={{ marginTop: 18 }}>
          <span className="muted">Total</span>
          <span className="total-price" style={{ color: 'var(--brand)' }}>{order.totalPrice.toFixed(2)} EGP</span>
        </div>
      </section>
      <div className="row">
        <Link href="/orders">Back to my orders</Link>
        <Link href={`/order-tracking/${order._id}`} className="btn">Track this order</Link>
      </div>
    </div>
  );
}
