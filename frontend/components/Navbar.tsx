'use client';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { clearSession, SessionUser } from '../lib/session';

const primary = [
  { href: '/restaurants', label: 'Restaurants' },
  { href: '/order-now', label: 'Order now' },
  { href: '/reservations', label: 'Reserve' },
  { href: '/track', label: 'Track' },
  { href: '/promotions', label: 'Offers' },
];

const more = [
  { href: '/orders', label: 'My orders' },
  { href: '/reviews/me', label: 'My reviews' },
  { href: '/reviews/new', label: 'Write a review' },
  { href: '/coupons', label: 'My coupons' },
  { href: '/live', label: 'Live restaurants' },
  { href: '/availability', label: 'Table availability' },
  { href: '/tables', label: 'Live tables' },
  { href: '/drivers', label: 'Drivers' },
  { href: '/how-ordering-works', label: 'How ordering works' },
  { href: '/how-reservations-work', label: 'How reservations work' },
  { href: '/how-delivery-works', label: 'How delivery works' },
  { href: '/about', label: 'About' },
];

const adminLinks = [
  { href: '/admin', label: 'Admin: restaurants & menu' },
  { href: '/admin/engagement', label: 'Admin: reviews & coupons' },
  { href: '/admin/operations', label: 'Admin: orders, deliveries & tables' },
  { href: '/deliveries', label: 'Admin: deliveries' },
];

export default function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [user, setUser] = useState<SessionUser | null>(null);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem('dinedash_user');
      setUser(raw ? JSON.parse(raw) : null);
    } catch {
      setUser(null);
    }
    setOpen(false);
  }, [pathname]);

  function logout() {
    clearSession();
    setUser(null);
    router.push('/login');
  }

  const isActive = (href: string) => pathname === href || (href !== '/' && pathname.startsWith(href + '/'));
  const initial = (user?.name || user?.email || '?').trim().charAt(0).toUpperCase();

  return (
    <header className={`topbar ${open ? 'open' : ''}`}>
      <div className="topbar-inner">
        <Link href="/" className="logo" aria-label="DineDash home">
          <span className="logo-mark" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round">
              <path d="M7 3v7a2 2 0 0 0 2 2v9M11 3v7M7 3v7M17 21V3c-2.2 1.4-3 4-3 7 0 1.5.8 2 2 2h1" />
            </svg>
          </span>
          DineDash
        </Link>

        <button className="nav-toggle" aria-label="Toggle menu" aria-expanded={open} onClick={() => setOpen((v) => !v)}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            {open ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
          </svg>
        </button>

        <nav className="nav-links" aria-label="Main">
          {primary.map((l) => (
            <Link key={l.href} href={l.href} className={isActive(l.href) ? 'active' : ''}>
              {l.label}
            </Link>
          ))}
          <details className="nav-more">
            <summary>More</summary>
            <div className="nav-menu">
              {more.map((l) => (
                <Link key={l.href} href={l.href}>{l.label}</Link>
              ))}
              {user?.role === 'admin' && (
                <>
                  <div className="nav-sep" />
                  {adminLinks.map((l) => (
                    <Link key={l.href} href={l.href}>{l.label}</Link>
                  ))}
                </>
              )}
            </div>
          </details>
        </nav>

        <div className="nav-actions">
          <Link href="/cart" className="cart-pill">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M5 7h14l-1.4 9.2a2 2 0 0 1-2 1.8H8.4a2 2 0 0 1-2-1.8L5 7zM9 7a3 3 0 0 1 6 0" />
            </svg>
            Cart
          </Link>
          {user ? (
            <>
              <span className="user-chip"><span className="avatar">{initial}</span>{user.name?.split(' ')[0] || user.email}</span>
              <button className="secondary small" onClick={logout}>Log out</button>
            </>
          ) : (
            <>
              <Link href="/login" className="btn secondary small">Log in</Link>
              <Link href="/register" className="btn small">Sign up</Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
