import { errorMessage } from './api';

export const API = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api';

export function adminToken(): string {
  if (typeof window === 'undefined') return '';
  return localStorage.getItem('dinedash_token') || sessionStorage.getItem('dd_token') || '';
}

export function isAdminUser(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return JSON.parse(localStorage.getItem('dinedash_user') || '{}').role === 'admin';
  } catch {
    return false;
  }
}

/** Calls the gateway with the admin token and unwraps the `{ data }` envelope some services use. */
export async function adminCall<T = any>(path: string, method = 'GET', body?: unknown): Promise<T> {
  const res = await fetch(`${API}${path}`, {
    method,
    cache: 'no-store',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken()}` },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  let json: any = null;
  try {
    json = await res.json();
  } catch {
    /* empty body */
  }
  if (!res.ok) throw new Error(errorMessage(json));
  return (json && typeof json === 'object' && 'data' in json ? json.data : json) as T;
}

/** Normalises list responses: array, `{ items }` or `{ data: [...] }`. */
export function asList<T = any>(v: any): T[] {
  if (Array.isArray(v)) return v;
  if (Array.isArray(v?.items)) return v.items;
  if (Array.isArray(v?.data)) return v.data;
  return [];
}
