export const API_URL =
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000/api";
export async function apiGet<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_URL}${path}`, init);
  if (!response.ok)
    throw new Error(`API ${response.status}: ${response.statusText}`);
  const json = await response.json();
  return (json?.success ? json.data : json) as T;
}
