import Link from 'next/link';
import { RestaurantTable, safeFetch, serverApi } from '@/lib/reservation-api';

// ISR: the page is served from cache and rebuilt in the background at most
// every 30 seconds. Table availability changes during the evening, so a page
// built once would go stale, but rebuilding on every request would be
// wasteful.
export const revalidate = 30;

export default async function AvailabilityPage() {
  const data = await safeFetch<{ total: number; items: RestaurantTable[] }>(
    `${serverApi.tables}/tables?limit=100`,
    { total: 0, items: [] },
    'static',
    30,
  );

  const builtAt = new Date().toISOString();
  const free = data.items.filter((t) => t.status === 'free').length;
  const taken = data.items.length - free;

  return (
    <main className="container">
      <h1>Table availability</h1>
      <p className="sub">
        <span className="badge render">ISR</span> Served from cache and rebuilt
        in the background every 30 seconds.
      </p>
      <p className="mono">rendered at {builtAt}</p>

      {data.items.length === 0 ? (
        <div className="note">
          No tables yet. Create one with a POST to the Table Service (see the
          README), then wait up to 30 seconds or refresh.
        </div>
      ) : (
        <>
          <p className="sub">
            {data.items.length} table(s) · {free} free · {taken} reserved or
            occupied
          </p>
          <div className="table-wrap">
            {data.items.map((t) => (
              <div className="table-row" key={t._id}>
                <span className="mono">#{t.tableNumber}</span>
                <span>
                  {t.capacity} seats · {t.location}
                </span>
                <span className={`badge ${t.status}`}>{t.status}</span>
                <Link className="mono" href={`/tables/${t._id}`}>
                  open →
                </Link>
              </div>
            ))}
          </div>
        </>
      )}
    </main>
  );
}
