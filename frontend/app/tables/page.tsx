'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { RestaurantTable, clientApi } from '@/lib/reservation-api';

// CSR: everything on this page runs in the browser.
// It is the demo of the real-time feature: the list updates itself through
// long polling, with no manual refresh.

const POLL_TIMEOUT_SECONDS = 25;

type UpdatesResponse = {
  changed: boolean;
  version: number;
  count: number;
  tables: RestaurantTable[];
  waitedMs: number;
};

export default function TablesPage() {
  const [restaurantId, setRestaurantId] = useState('');
  const [tables, setTables] = useState<RestaurantTable[]>([]);
  const [version, setVersion] = useState(0);
  const [connected, setConnected] = useState(false);
  const [pushes, setPushes] = useState(0);
  const [lastUpdate, setLastUpdate] = useState<string>('—');
  const [error, setError] = useState('');
  const [waiting, setWaiting] = useState(false);
  const [restaurants, setRestaurants] = useState<{ _id: string; name: string }[]>([]);

  useEffect(() => {
    fetch(`${clientApi.tables}/restaurants`)
      .then((r) => r.json())
      .then((d) => setRestaurants(d.data || []))
      .catch(() => setRestaurants([]));
  }, []);

  const stopRef = useRef(false);

  // Read ?restaurantId= after mount so the page can stay static.
  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get('restaurantId');
    if (id) setRestaurantId(id);
  }, []);

  const applyResponse = useCallback((data: UpdatesResponse) => {
    if (data.version) setVersion(data.version);
    if (data.changed) {
      setTables(data.tables);
      setLastUpdate(new Date().toLocaleTimeString());
      setPushes((n) => n + 1);
    }
  }, []);

  useEffect(() => {
    if (!restaurantId) return;

    stopRef.current = false;
    setError('');
    setConnected(true);

    let currentVersion = 0;

    async function loop() {
      while (!stopRef.current) {
        try {
          setWaiting(true);
          const url =
            `${clientApi.tables}/tables/updates?since=${currentVersion}` +
            `&timeout=${POLL_TIMEOUT_SECONDS}` +
            (restaurantId ? `&restaurantId=${restaurantId}` : '');

          const res = await fetch(url, { cache: 'no-store' });
          if (!res.ok) throw new Error(`Table Service answered ${res.status}`);

          const data: UpdatesResponse = await res.json();
          currentVersion = data.version || currentVersion;
          applyResponse(data);
          setError('');
        } catch (err: any) {
          if (stopRef.current) return;
          setError(err.message || 'Lost connection to the Table Service');
          setConnected(false);
          // Back off a little so a dead service is not hammered.
          await new Promise((r) => setTimeout(r, 2000));
          setConnected(true);
        } finally {
          setWaiting(false);
        }
      }
    }

    loop();

    return () => {
      stopRef.current = true;
    };
  }, [restaurantId, applyResponse]);

  return (
    <main className="container">
      <h1>Live table availability</h1>
      <p className="sub">
        <span className="badge render">CSR</span> Rendered in the browser and
        kept current with long polling: the request stays open on the server
        until a table actually changes.
      </p>

      <label className="field" style={{ maxWidth: 420 }}>
        <span>Restaurant</span>
        {restaurants.length > 0 ? (
          <select value={restaurantId} onChange={(e) => setRestaurantId(e.target.value)}>
            <option value="">Choose a restaurant…</option>
            {restaurants.map((r) => (
              <option key={r._id} value={r._id}>{r.name}</option>
            ))}
          </select>
        ) : (
          <input
            value={restaurantId}
            onChange={(e) => setRestaurantId(e.target.value)}
            placeholder="restaurant id"
          />
        )}
      </label>

      <div className="live">
        <span className={`dot ${waiting ? 'waiting' : ''}`} />
        {connected
          ? waiting
            ? 'Waiting for a change…'
            : 'Connected'
          : 'Reconnecting…'}
        <span className="mono">
          · {pushes} live update(s) · last change {lastUpdate} · version {version}
        </span>
      </div>

      {error && <p className="err">{error}</p>}

      {tables.length === 0 ? (
        <div className="note">
          No tables yet. Open <strong>Book a table</strong> in a second tab and
          make a reservation, then watch this list change on its own.
        </div>
      ) : (
        <div className="table-wrap">
          {tables.map((t) => (
            <div className="table-row" key={t._id}>
              <span className="mono">#{t.tableNumber}</span>
              <span>
                {t.capacity} seats · {t.location}
              </span>
              <span className={`badge ${t.status}`}>{t.status}</span>
              <span className="mono">{t._id.slice(-6)}</span>
            </div>
          ))}
        </div>
      )}
    </main>
  );
}
