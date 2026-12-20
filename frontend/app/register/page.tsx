'use client';
import Link from 'next/link';
import { FormEvent, useState } from 'react';
import { useRouter } from 'next/navigation';
import { saveSession } from '@/lib/session';

export default function RegisterPage() {
  const router = useRouter();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError(''); setBusy(true);
    const form = new FormData(event.currentTarget);
    try {
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api'}/auth/register`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: form.get('name'), email: form.get('email'), password: form.get('password') }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message || 'Registration failed');
      saveSession(result.accessToken, result.user); router.push('/');
    } catch (e) { setError(e instanceof Error ? e.message : 'Registration failed'); }
    finally { setBusy(false); }
  }
  return (
    <div className="auth-wrap">
      <h1 style={{ fontSize: '2.1rem' }}>Create your account</h1>
      <p className="muted">It takes a few seconds, and you can start ordering right away.</p>
      <form onSubmit={submit} className="panel form">
        <label className="field"><span>Full name</span><input name="name" placeholder="Nour Hassan" autoComplete="name" required minLength={2} /></label>
        <label className="field"><span>Email</span><input name="email" type="email" placeholder="you@example.com" autoComplete="email" required /></label>
        <label className="field"><span>Password</span><input name="password" type="password" placeholder="At least 8 characters" autoComplete="new-password" required minLength={8} /></label>
        <button disabled={busy}>{busy ? 'Creating account…' : 'Create account'}</button>
        {error && <p className="error" role="alert" style={{ margin: 0 }}>{error}</p>}
      </form>
      <p className="muted">Already have an account? <Link href="/login">Log in</Link></p>
    </div>
  );
}
