/**
 * The demo keeps the JWT in localStorage.
 *
 * In a finished system the Authentication Service would set an httpOnly
 * cookie. For this project the token is pasted once from
 * `node scripts/make-token.js` (in the table-service folder), which keeps the
 * demo short without weakening the service-side guards.
 */
const KEY = 'dinedash_token';

export function getToken(): string {
  if (typeof window === 'undefined') return '';
  return window.localStorage.getItem(KEY) || '';
}

export function setToken(value: string) {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(KEY, value);
}

export function authHeaders(): Record<string, string> {
  const token = getToken();
  return token ? { authorization: `Bearer ${token}` } : {};
}
