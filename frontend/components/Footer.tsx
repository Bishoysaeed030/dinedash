import Link from 'next/link';

export default function Footer() {
  return (
    <footer className="footer">
      <div className="footer-inner">
        <div>
          <strong style={{ fontFamily: 'var(--display)', color: 'var(--ink)', fontSize: '1.1rem' }}>DineDash</strong>
          <p style={{ margin: '4px 0 0' }}>Order food, book a table, and follow your delivery. Payment and GPS are simulated.</p>
        </div>
        <div className="footer-links">
          <Link href="/restaurants">Restaurants</Link>
          <Link href="/reservations">Reserve</Link>
          <Link href="/track">Track delivery</Link>
          <Link href="/promotions">Offers</Link>
          <Link href="/about">About</Link>
        </div>
      </div>
    </footer>
  );
}
