'use client';

import { useEffect, useState } from 'react';
import { RestaurantTable, clientApi } from '@/lib/reservation-api';
import { authHeaders, getToken, setToken } from '@/lib/token';

// CSR: the booking form is entirely client-side. It calls the Reservation
// Service, which in turn checks the Restaurant Service and holds the table on
// the Table Service.

export default function ReservationsPage() {
  const [token, setTokenState] = useState('');
  const [restaurantId, setRestaurantId] = useState('');
  const [tables, setTables] = useState<RestaurantTable[]>([]);
  const [form, setForm] = useState({
    customerName: '',
    customerPhone: '',
    partySize: 2,
    date: '',
    time: '20:00',
    tableId: '',
  });
  const [restaurants, setRestaurants] = useState<{ _id: string; name: string }[]>([]);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setTokenState(getToken());

    const params = new URLSearchParams(window.location.search);
    const rid = params.get('restaurantId') || '';
    setRestaurantId(rid);
  }, []);

  useEffect(() => {
    fetch(`${clientApi.tables}/restaurants`)
      .then((r) => r.json())
      .then((d) => setRestaurants(d.data || []))
      .catch(() => setRestaurants([]));
  }, []);

  useEffect(() => {
    if (!restaurantId) {
      setTables([]);
      return;
    }
    fetch(
      `${clientApi.tables}/tables?restaurantId=${restaurantId}&status=free`,
    )
      .then((r) => r.json())
      .then((d) => setTables(d.items || []))
      .catch(() => setTables([]));
  }, [restaurantId]);

  function update(field: string, value: string | number) {
    setForm((f) => ({ ...f, [field]: value }));
    setError('');
    setMessage('');
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setMessage('');

    if (!token) {
      setError(
        'Please log in first so we can book the table for your account.',
      );
      return;
    }

    setBusy(true);
    try {
      const res = await fetch(`${clientApi.reservations}/reservations`, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          ...authHeaders(),
        },
        body: JSON.stringify({
          restaurantId,
          customerName: form.customerName,
          customerPhone: form.customerPhone,
          partySize: Number(form.partySize),
          date: form.date,
          time: form.time,
          ...(form.tableId ? { tableId: form.tableId } : {}),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(
          typeof data.message === 'string'
            ? data.message
            : JSON.stringify(data.message || data),
        );
      }

      setMessage(
        `Reserved. Status: ${data.status}${
          data.tableId ? ' · the table is now held for you' : ''
        }. Open the Live tables page to see it change by itself.`,
      );
      setForm((f) => ({ ...f, customerName: '', tableId: '' }));
    } catch (err: any) {
      setError(err.message || 'Could not create the reservation');
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="container">
      <h1>Book a table</h1>
      <p className="sub">
        Choose a restaurant, a day and a time. We check the restaurant, hold the
        table for you, and refuse a table that is already taken. <span className="badge render">CSR</span>
      </p>

      {!token && (
        <label className="field" style={{ maxWidth: 620 }}>
          <span>Access token (log in to fill this automatically)</span>
          <input
            value={token}
            onChange={(e) => {
              setTokenState(e.target.value);
              setToken(e.target.value);
            }}
            placeholder="paste a token, or log in"
          />
        </label>
      )}

      <form onSubmit={submit} style={{ maxWidth: 620 }}>
        <label className="field">
          <span>Restaurant</span>
          {restaurants.length > 0 ? (
            <select value={restaurantId} onChange={(e) => setRestaurantId(e.target.value)} required>
              <option value="" disabled>Choose a restaurant…</option>
              {restaurants.map((r) => (
                <option key={r._id} value={r._id}>{r.name}</option>
              ))}
            </select>
          ) : (
            <input
              value={restaurantId}
              onChange={(e) => setRestaurantId(e.target.value)}
              placeholder="restaurant id"
              required
            />
          )}
        </label>

        <label className="field">
          <span>Name</span>
          <input
            value={form.customerName}
            onChange={(e) => update('customerName', e.target.value)}
            placeholder="Nour Hassan"
            required
          />
        </label>

        <label className="field">
          <span>Phone</span>
          <input
            value={form.customerPhone}
            onChange={(e) => update('customerPhone', e.target.value)}
            placeholder="01099887766"
            required
          />
        </label>

        <label className="field">
          <span>Party size</span>
          <input
            type="number"
            min={1}
            max={30}
            value={form.partySize}
            onChange={(e) => update('partySize', e.target.value)}
          />
        </label>

        <label className="field">
          <span>Date</span>
          <input
            type="date"
            value={form.date}
            onChange={(e) => update('date', e.target.value)}
            required
          />
        </label>

        <label className="field">
          <span>Time</span>
          <input
            type="time"
            value={form.time}
            onChange={(e) => update('time', e.target.value)}
            required
          />
        </label>

        <label className="field">
          <span>Table (optional)</span>
          <select
            value={form.tableId}
            onChange={(e) => update('tableId', e.target.value)}
          >
            <option value="">Let the restaurant decide</option>
            {tables.map((t) => (
              <option key={t._id} value={t._id}>
                Table {t.tableNumber} — {t.capacity} seats
              </option>
            ))}
          </select>
        </label>

        <button className="primary" type="submit" disabled={busy}>
          {busy ? 'Booking…' : 'Book table'}
        </button>

        {message && <p className="ok">{message}</p>}
        {error && <p className="err">{error}</p>}
      </form>
    </main>
  );
}
