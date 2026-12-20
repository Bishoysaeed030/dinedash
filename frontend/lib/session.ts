export type SessionUser = { id: string; name: string; email: string; role: string };

export function saveSession(accessToken: string, user: SessionUser) {
  localStorage.setItem('dinedash_token', accessToken);
  localStorage.setItem('dinedash_user', JSON.stringify(user));
  document.cookie = `dinedash_token=${encodeURIComponent(accessToken)}; Path=/; SameSite=Lax`;
}

export function clearSession() {
  localStorage.removeItem('dinedash_token');
  localStorage.removeItem('dinedash_user');
  document.cookie = 'dinedash_token=; Path=/; Max-Age=0; SameSite=Lax';
}
export function getToken(): string | null {
  if (typeof window === 'undefined') {
    return null;
  }

  return localStorage.getItem('dinedash_token');
}