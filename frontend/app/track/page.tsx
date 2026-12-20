'use client';

// CSR: everything happens in the browser. It opens an SSE connection
// (EventSource) to the Delivery Service and updates the UI in real time.
import { useEffect, useState } from 'react';
import { authHeaders } from '../../lib/order-api';

const FLOW = ['pending', 'assigned', 'picked_up', 'on_the_way', 'delivered'];
const BASE = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000/api';

interface DeliveryState {
  orderId: string;
  status: string;
  driverId: string | null;
  deliveryAddress: string;
}

export default function TrackPage() {
  const [input, setInput] = useState('');
  const [id, setId] = useState('');
  const [delivery, setDelivery] = useState<DeliveryState | null>(null);
  const [connected, setConnected] = useState(false);
  const [error, setError] = useState('');

  // Arrive from an order (?orderId=...) or from a delivery link (?id=...): look the delivery up for the user.
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const deliveryId = q.get('id');
    const orderId = q.get('orderId');
    if (deliveryId) {
      setInput(deliveryId);
      setId(deliveryId);
    } else if (orderId) {
      fetch(`${BASE}/deliveries/order/${orderId}`, { headers: authHeaders() })
        .then((r) => (r.ok ? r.json() : Promise.reject(new Error('No delivery has been created for this order yet.'))))
        .then((d) => {
          if (d?._id) {
            setInput(d._id);
            setId(d._id);
          }
        })
        .catch((e) => setError(e.message || 'Could not find the delivery for this order.'));
    }
  }, []);

  useEffect(() => {
    if (!id) return;
    setDelivery(null);
    setError('');
    const source = new EventSource(`${BASE}/deliveries/${id}/events`);
    source.onopen = () => setConnected(true);
    source.onmessage = (e) => {
      const msg = JSON.parse(e.data);
      setDelivery(msg.delivery);
    };
    source.onerror = () => {
      setConnected(false);
      setError('Connection lost or delivery not found.');
    };
    return () => source.close();
  }, [id]);

  const reached = delivery ? FLOW.indexOf(delivery.status) : -1;

  return (
    <>
      <h1>Track a delivery <span className="tag">CSR · SSE</span></h1>
      <p className="sub">Paste your delivery ID to follow it live. The page listens to Server-Sent Events, so it updates without refreshing.</p>
      <div className="row" style={{ justifyContent: 'flex-start', margin: '18px 0' }}>
        <input
          placeholder="Delivery ID"
          value={input}
          style={{ minWidth: 280 }}
          onChange={(e) => setInput(e.target.value.trim())}
        />
        <button onClick={() => setId(input)}>Track</button>
      </div>
      {id && <div className="live"><span className={`dot ${connected ? '' : 'waiting'}`} />{connected ? 'Live: connected' : 'Connecting…'}</div>}
      {error && <p className="error">{error}</p>}
      {delivery && (
        <div className="panel">
          <p><strong>Order:</strong> {delivery.orderId}</p>
          <p><strong>Address:</strong> {delivery.deliveryAddress}</p>
          <p><strong>Driver:</strong> {delivery.driverId ?? 'not assigned yet'}</p>
          {delivery.status === 'cancelled' ? (
            <p><span className="badge">cancelled</span></p>
          ) : (
            <div className="steps">
              {FLOW.map((s, i) => (
                <span key={s} className={i <= reached ? 'step done' : 'step'}>{s}</span>
              ))}
            </div>
          )}
        </div>
      )}
    </>
  );
}
