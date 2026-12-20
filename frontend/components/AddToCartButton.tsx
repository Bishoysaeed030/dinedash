'use client';
import { useState } from 'react';
import Link from 'next/link';
import { addToCart } from '../lib/cart-api';
import { getCurrentUserId } from '../lib/order-api';

type State = 'idle' | 'busy' | 'added' | 'error' | 'auth';

export default function AddToCartButton({ menuItemId, disabled }: { menuItemId: string; disabled?: boolean }) {
  const [state, setState] = useState<State>('idle');
  const [message, setMessage] = useState('');

  async function add() {
    if (!window.localStorage.getItem('dinedash_token')) {
      setState('auth');
      return;
    }
    setState('busy');
    try {
      await addToCart(getCurrentUserId(), menuItemId, 1);
      setState('added');
      setTimeout(() => setState('idle'), 1800);
    } catch (e) {
      setMessage(e instanceof Error ? e.message : 'Could not add this item');
      setState('error');
    }
  }

  if (state === 'auth') return <Link href="/login" className="btn small">Sign in to order</Link>;

  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
      <button className="small" onClick={add} disabled={disabled || state === 'busy'}>
        {state === 'added' ? 'Added ✓' : state === 'busy' ? 'Adding…' : 'Add to cart'}
      </button>
      {state === 'error' && <span className="error small">{message}</span>}
    </span>
  );
}
