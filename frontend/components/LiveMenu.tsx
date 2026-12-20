'use client';
import { MENU_API, MenuItem } from '../lib/api';
import { usePolling } from '../lib/usePolling';
import AddToCartButton from './AddToCartButton';

export default function LiveMenu({ restaurantId, initial }: { restaurantId: string; initial: MenuItem[] }) {
  const { items, lastSync, error } = usePolling<MenuItem>(`${MENU_API}/restaurants/${restaurantId}/menu`, initial, 5000);

  const byCategory = items.reduce<Record<string, MenuItem[]>>((acc, i) => {
    (acc[i.category] ||= []).push(i);
    return acc;
  }, {});

  return (
    <section>
      <div className="sync-line">
        <span className={`dot ${error ? 'waiting' : ''}`} />
        <span>
          Menu refreshes every 5s (short polling){lastSync ? `, last sync ${lastSync.toLocaleTimeString()}` : ''}
          {error && <span className="error"> {error}</span>}
        </span>
      </div>
      {Object.keys(byCategory).length === 0 && <div className="note" style={{ marginTop: 16 }}>No menu items yet. Check back soon.</div>}
      {Object.entries(byCategory).sort(([a], [b]) => a.localeCompare(b)).map(([cat, list]) => (
        <div key={cat}>
          <div className="menu-cat"><h3>{cat}</h3></div>
          <ul className="menu">
            {[...list].sort((a, b) => a.name.localeCompare(b.name)).map((i) => (
              <li key={i._id} className={i.isAvailable ? '' : 'unavailable'}>
                <div>
                  <div className="dish-name">{i.name}</div>
                  {i.description && <div className="muted small">{i.description}</div>}
                  {!i.isAvailable && <span className="badge closed">Unavailable</span>}
                </div>
                <div className="dish-side">
                  <span className="price">{i.price.toFixed(2)} EGP</span>
                  <AddToCartButton menuItemId={i._id} disabled={!i.isAvailable} />
                </div>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </section>
  );
}
