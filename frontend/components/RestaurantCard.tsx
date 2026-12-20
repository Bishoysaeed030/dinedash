import Link from 'next/link';
import { Restaurant } from '../lib/api';

export default function RestaurantCard({ r }: { r: Restaurant }) {
  return (
    <Link href={`/restaurants/${r._id}`} className="card">
      <div className="card-media">
        {r.imageUrl ? <img src={r.imageUrl} alt={r.name} /> : <span aria-hidden="true">{r.name.charAt(0).toUpperCase()}</span>}
        <span className={`badge ${r.isOpen ? 'open' : 'closed'}`}>{r.isOpen ? 'Open now' : 'Closed'}</span>
      </div>
      <div className="card-body">
        <h3>{r.name}</h3>
        <div className="meta">
          <span className="chip">{r.cuisine}</span>
          <span>{r.openingHours}</span>
        </div>
        <p className="muted small" style={{ marginTop: 10, marginBottom: 0 }}>{r.address}</p>
      </div>
    </Link>
  );
}
