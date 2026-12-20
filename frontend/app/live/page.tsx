'use client';
// CSR: everything is fetched in the browser. Short polling keeps the list fresh.
import RestaurantCard from '../../components/RestaurantCard';
import { RESTAURANT_API, Restaurant } from '../../lib/api';
import { usePolling } from '../../lib/usePolling';

export default function LivePage() {
  const { items, lastSync, error } = usePolling<Restaurant>(`${RESTAURANT_API}/restaurants`, [], 5000);
  const sorted = [...items].sort((a, b) => a.name.localeCompare(b.name));
  return (
    <>
      <h1>Live restaurants <span className="tag">CSR · short polling</span></h1>
      <div className="live">
        <span className={`dot ${lastSync ? '' : 'waiting'}`} />
        <span>
          {lastSync ? `Last sync ${lastSync.toLocaleTimeString()}` : 'Connecting…'}. Checks every 5 seconds for open/closed changes and new restaurants.
        </span>
        {error && <span className="error">{error}</span>}
      </div>
      <div className="grid">{sorted.map((r) => <RestaurantCard key={r._id} r={r} />)}</div>
    </>
  );
}
