import RestaurantCard from '../../components/RestaurantCard';
import { RESTAURANT_API, Restaurant } from '../../lib/api';

// ISR: the page is served statically and regenerated in the background at most every 30 seconds.
export const revalidate = 30;

async function getRestaurants(): Promise<Restaurant[]> {
  try {
    const res = await fetch(`${RESTAURANT_API}/restaurants`, { next: { revalidate: 30 } });
    if (!res.ok) return [];
    return (await res.json()).data;
  } catch {
    return []; // service unreachable at build time: page regenerates on a later request
  }
}

export default async function RestaurantsPage() {
  const restaurants = await getRestaurants();
  return (
    <>
      <div className="section-head">
        <div>
          <h1 style={{ marginBottom: 6 }}>Restaurants <span className="tag">ISR · 30s</span></h1>
          <p className="muted" style={{ margin: 0 }}>{restaurants.length} place{restaurants.length === 1 ? '' : 's'} to order from or book.</p>
        </div>
      </div>
      {restaurants.length === 0 && <div className="note">No restaurants are available right now. Please check back in a moment.</div>}
      <div className="grid">{restaurants.map((r) => <RestaurantCard key={r._id} r={r} />)}</div>
    </>
  );
}
