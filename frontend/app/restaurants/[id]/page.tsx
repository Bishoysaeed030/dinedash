import Link from 'next/link';
import { notFound } from 'next/navigation';
import LiveMenu from '../../../components/LiveMenu';
import { MENU_API, MenuItem, RESTAURANT_API, Restaurant } from '../../../lib/api';

// SSR: rendered on every request so the restaurant status and menu are always current.
export const dynamic = 'force-dynamic';

export default async function RestaurantPage({ params }: { params: { id: string } }) {
  let restaurant: Restaurant;
  let menu: MenuItem[] = [];
  try {
    const [rRes, mRes] = await Promise.all([
      fetch(`${RESTAURANT_API}/restaurants/${params.id}`, { cache: 'no-store' }),
      fetch(`${MENU_API}/restaurants/${params.id}/menu`, { cache: 'no-store' }),
    ]);
    if (rRes.status === 404 || rRes.status === 400) notFound();
    if (!rRes.ok) throw new Error('Restaurant service error');
    restaurant = (await rRes.json()).data;
    if (mRes.ok) menu = (await mRes.json()).data;
  } catch (e: any) {
    if (e?.digest?.startsWith?.('NEXT_NOT_FOUND')) throw e;
    return <div className="note">Could not load this restaurant right now. Please try again.</div>;
  }

  return (
    <>
      <header className="rest-head">
        <div style={{ position: 'relative', zIndex: 1 }}>
          <h1>{restaurant.name} <span className="tag">SSR</span></h1>
          <p className="muted" style={{ marginBottom: 10 }}>
            {restaurant.cuisine} · {restaurant.openingHours} · <span className={`badge ${restaurant.isOpen ? 'open' : 'closed'}`}>{restaurant.isOpen ? 'Open now' : 'Closed'}</span>
          </p>
          <p className="muted small" style={{ margin: 0 }}>{restaurant.address}{restaurant.phone ? ` · ${restaurant.phone}` : ''}</p>
        </div>
        <div className="rest-actions">
          <Link href={`/reservations?restaurantId=${restaurant._id}`} className="btn solid">Book a table</Link>
          <Link href={`/tables?restaurantId=${restaurant._id}`} className="btn ghost">Live tables</Link>
          <Link href={`/restaurants/${restaurant._id}/reviews`} className="btn ghost">Reviews</Link>
        </div>
      </header>

      <div className="section-head"><h2>Menu</h2><Link href="/cart">View cart</Link></div>
      <LiveMenu restaurantId={restaurant._id} initial={menu} />
    </>
  );
}
