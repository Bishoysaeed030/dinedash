/**
 * One place for the base URLs of the two services of this part.
 *
 * Server components read the plain variables, client components read the
 * NEXT_PUBLIC_ ones, because only those reach the browser.
 */
export const serverApi = {
  reservations: process.env.API_URL || process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api',
  tables: process.env.API_URL || process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api',
};

export const clientApi = {
  tables: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api',
  reservations:
    process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api',
};

export type RestaurantTable = {
  _id: string;
  restaurantId: string;
  tableNumber: number;
  capacity: number;
  location: string;
  status: 'free' | 'reserved' | 'occupied';
};

/**
 * Server-side fetch that never throws.
 *
 * The page can be built while the services are down, and a service being
 * unreachable should show an empty list with a note rather than a 500 page.
 */
export async function safeFetch<T>(
  url: string,
  fallback: T,
  mode: 'static' | 'no-store' = 'static',
  revalidateSeconds?: number,
): Promise<T> {
  try {
    const init: any =
      mode === 'no-store'
        ? { cache: 'no-store' }
        : {
            // static: cached forever (SSG). With revalidateSeconds it becomes
            // ISR: cached, then rebuilt in the background after that many
            // seconds.
            next: { revalidate: revalidateSeconds ?? false },
          };

    const res = await fetch(url, {
      headers: { accept: 'application/json' },
      ...init,
    });
    if (!res.ok) return fallback;
    return (await res.json()) as T;
  } catch {
    return fallback;
  }
}
