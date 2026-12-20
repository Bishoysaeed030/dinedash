import Link from 'next/link';
import { RestaurantTable, safeFetch, serverApi } from '@/lib/reservation-api';

// SSR: rendered on the server for every request, never cached. The status of a
// table changes during the evening, so a cached copy would be wrong.
export const dynamic = 'force-dynamic';

export default async function TablePage({
  params,
}: {
  params: { id: string };
}) {
  const table = await safeFetch<RestaurantTable | null>(
    `${serverApi.tables}/tables/${params.id}`,
    null,
    'no-store',
  );

  if (!table) {
    return (
      <main className="container">
        <h1>Table not found</h1>
        <p className="sub">
          <span className="badge render">SSR</span> Rendered on the server for
          this request.
        </p>
        <Link href="/availability">Back to availability</Link>
      </main>
    );
  }

  return (
    <main className="container">
      <h1>Table #{table.tableNumber}</h1>
      <p className="sub">
        <span className="badge render">SSR</span> Rendered on the server for
        every request, with the current status.
      </p>

      <div className="table-wrap">
        <div className="table-row">
          <span className="mono">status</span>
          <span className={`badge ${table.status}`}>{table.status}</span>
        </div>
        <div className="table-row">
          <span className="mono">seats</span>
          <span>{table.capacity}</span>
        </div>
        <div className="table-row">
          <span className="mono">location</span>
          <span>{table.location}</span>
        </div>
        <div className="table-row">
          <span className="mono">restaurant</span>
          <span>{table.restaurantId}</span>
        </div>
        <div className="table-row">
          <span className="mono">id</span>
          <span>{table._id}</span>
        </div>
      </div>

      <p className="sub">
        <Link href={`/reservations?restaurantId=${table.restaurantId}`}>
          Book this restaurant
        </Link>{' '}
        · <Link href="/availability">All tables</Link>
      </p>
    </main>
  );
}
