import Link from 'next/link';
import RestaurantCard from '../components/RestaurantCard';
import { RESTAURANT_API, Restaurant } from '../lib/api';

// ISR: the home page is served from cache and refreshed in the background every 30 seconds.
export const revalidate = 30;

async function getFeatured(): Promise<Restaurant[]> {
  try {
    const res = await fetch(`${process.env.API_URL ?? RESTAURANT_API}/restaurants`, { next: { revalidate: 30 } });
    if (!res.ok) return [];
    const list: Restaurant[] = (await res.json()).data ?? [];
    return list.filter((r) => r.isOpen).slice(0, 3);
  } catch {
    return [];
  }
}

export default async function Home() {
  const featured = await getFeatured();
  return (
    <>
      <section className="hero">
        <div>
          <h1>Dinner at your door, or a table waiting for you.</h1>
          <p className="lead">
            Order from restaurants near you, watch the status change live, or book a table for tonight in a couple of taps.
          </p>
          <div className="hero-cta">
            <Link href="/restaurants" className="btn lg">Browse restaurants</Link>
            <Link href="/reservations" className="btn lg ghost">Book a table</Link>
          </div>
        </div>
      </section>

      <nav className="paths" aria-label="What would you like to do">
        <Link href="/order-now"><strong>Order food</strong><span>Pick dishes, check out, track it live.</span></Link>
        <Link href="/reservations"><strong>Reserve a table</strong><span>Choose the day, time and party size.</span></Link>
        <Link href="/track"><strong>Track a delivery</strong><span>Follow the driver, step by step.</span></Link>
      </nav>

      <section>
        <div className="section-head">
          <h2>Open right now</h2>
          <Link href="/restaurants">See all restaurants</Link>
        </div>
        {featured.length === 0 ? (
          <div className="note">No restaurants to show yet. Start the Restaurant Service or add one from the admin page.</div>
        ) : (
          <div className="grid">{featured.map((r) => <RestaurantCard key={r._id} r={r} />)}</div>
        )}
      </section>

      <section className="how" aria-label="How it works">
        <div className="how-step"><span className="num">1</span><h3>Choose</h3><p>Open a restaurant, read the live menu and add what you like to your cart.</p></div>
        <div className="how-step"><span className="num">2</span><h3>Check out</h3><p>Enter your address, place the order, and use a coupon if you have one. Payment is simulated.</p></div>
        <div className="how-step"><span className="num">3</span><h3>Follow it</h3><p>Your order status and delivery progress update on screen without refreshing.</p></div>
      </section>
    </>
  );
}
