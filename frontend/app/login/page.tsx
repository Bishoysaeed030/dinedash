'use client';
import Link from 'next/link';
import { FormEvent, useState } from 'react';
import { useRouter } from 'next/navigation';
import { saveSession } from '@/lib/session';

export default function LoginPage() {
  const router = useRouter();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError(''); setBusy(true);
    const form = new FormData(event.currentTarget);
    try {
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api'}/auth/login`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: form.get('email'), password: form.get('password') }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message || 'Login failed');
      saveSession(result.accessToken, result.user); router.push('/');
    } catch (e) { setError(e instanceof Error ? e.message : 'Login failed'); }
    finally { setBusy(false); }
  }
  return (
    <div className="auth-wrap">
      <h1 style={{ fontSize: '2.1rem' }}>Welcome back</h1>
      <p className="muted">Log in to order, reserve and track your deliveries.</p>
      <form onSubmit={submit} className="panel form">
        <label className="field"><span>Email</span><input name="email" type="email" placeholder="you@example.com" autoComplete="email" required /></label>
        <label className="field"><span>Password</span><input name="password" type="password" placeholder="Your password" autoComplete="current-password" required /></label>
        <button disabled={busy}>{busy ? 'Logging in…' : 'Log in'}</button>
        {error && <p className="error" role="alert" style={{ margin: 0 }}>{error}</p>}
      </form>
      <p className="muted">New here? <Link href="/register">Create an account</Link></p>
    </div>
  );
}
