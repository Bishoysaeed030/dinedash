'use client';
import { useEffect, useRef, useState } from 'react';

/**
 * HTTP short polling: ask the server every `intervalMs` for items changed since the last timestamp.
 * Every 6th tick does a full refresh so deletions are also picked up.
 */
export function usePolling<T extends { _id: string; updatedAt: string }>(
  url: string,
  initial: T[] = [],
  intervalMs = 5000,
) {
  const [items, setItems] = useState<T[]>(initial);
  const [lastSync, setLastSync] = useState<Date | null>(null);
  const [error, setError] = useState<string | null>(null);
  const since = useRef<string | undefined>(
    initial.length ? initial.map((i) => i.updatedAt).sort().pop() : undefined,
  );

  useEffect(() => {
    let stopped = false;
    let tickCount = 0;

    async function tick() {
      const full = tickCount % 6 === 0 && tickCount !== 0;
      tickCount++;
      try {
        const u = new URL(url);
        if (since.current && !full) u.searchParams.set('since', since.current);
        const res = await fetch(u.toString(), { cache: 'no-store' });
        if (!res.ok) throw new Error(`Server responded ${res.status}`);
        const changed: T[] = (await res.json()).data;
        if (stopped) return;
        if (full || !since.current) {
          setItems(changed);
        } else if (changed.length) {
          setItems((prev) => {
            const map = new Map(prev.map((i) => [i._id, i]));
            changed.forEach((c) => map.set(c._id, c));
            return Array.from(map.values());
          });
        }
        if (changed.length) since.current = changed.map((c) => c.updatedAt).sort().pop();
        setLastSync(new Date());
        setError(null);
      } catch (e: any) {
        if (!stopped) setError(e.message || 'Polling failed');
      }
    }

    tick();
    const id = setInterval(tick, intervalMs);
    return () => {
      stopped = true;
      clearInterval(id);
    };
  }, [url, intervalMs]);

  return { items, lastSync, error };
}
