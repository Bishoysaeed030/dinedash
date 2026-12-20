import Link from 'next/link';
import AddToCartButton from '../../components/AddToCartButton';
import { MENU_API, MenuItem, RESTAURANT_API, Restaurant } from '../../lib/api';

// ISR (Member 3, ordering): the page is built from Restaurant + Menu data and regenerated
// in the background at most every 60 seconds. Fast for everyone, and never very stale.
export const revalidate = 60;

type Section = { restaurant: Restaurant; items: MenuItem[] };

async function getSections(): Promise<Section[]> {
  const base = process.env.API_URL ?? RESTAURANT_API;
  const menuBase = process.env.API_URL ?? MENU_API;
  try {
    const res = await fetch(`${base}/restaurants`, { next: { revalidate: 60 } });
    if (!res.ok) return [];
    const restaurants: Restaurant[] = ((await res.json()).data ?? []).filter((r: Restaurant) => r.isOpen).slice(0, 6);
    const sections = await Promise.all(
      restaurants.map(async (restaurant) => {
        try {
          const m = await fetch(`${menuBase}/restaurants/${restaurant._id}/menu`, { next: { revalidate: 60 } });
          const items: MenuItem[] = m.ok ? (await m.json()).data ?? [] : [];
          return { restaurant, items: items.filter((i) => i.isAvailable).slice(0, 6) };
        } catch {
          return { restaurant, items: [] as MenuItem[] };
        }
      }),
    );
    return sections.filter((s) => s.items.length > 0);
  } catch {
    return [];
  }
}

export default async function OrderNowPage() {
  const sections = await getSections();
  return (
    <>
      <h1>Order now <span className="tag">ISR · 60s</span></h1>
      <p className="sub">Popular dishes from restaurants that are open. Add what you want, then check out from your cart.</p>
      {sections.length === 0 && <div className="note" style={{ marginTop: 24 }}>No dishes to show yet. Restaurants and menus will appear here as soon as they are added.</div>}
      {sections.map(({ restaurant, items }) => (
        <section key={restaurant._id}>
          <div className="menu-cat">
            <h3>{restaurant.name}</h3>
            <span className="chip">{restaurant.cuisine}</span>
          </div>
          <ul className="menu">
            {items.map((i) => (
              <li key={i._id}>
                <div>
                  <div className="dish-name">{i.name}</div>
                  {i.description && <div className="muted small">{i.description}</div>}
                </div>
                <div className="dish-side">
                  <span className="price">{i.price.toFixed(2)} EGP</span>
                  <AddToCartButton menuItemId={i._id} />
                </div>
              </li>
            ))}
          </ul>
          <p className="small"><Link href={`/restaurants/${restaurant._id}`}>See the full menu of {restaurant.name}</Link></p>
        </section>
      ))}
      <div style={{ marginTop: 28 }}><Link href="/cart" className="btn lg">Go to cart</Link></div>
    </>
  );
}
