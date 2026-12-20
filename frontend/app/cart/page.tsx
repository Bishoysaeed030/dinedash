'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

import { Cart, getCurrentUserId } from '../../lib/order-api';
import {
    getCart,
    updateCartItem,
    removeCartItem,
    clearCart,
} from '../../lib/cart-api';



export default function CartPage() {
    const router = useRouter();

    const [userId, setUserId] = useState('');
    const [cart, setCart] = useState<Cart | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    useEffect(() => { const id = getCurrentUserId(); if (!id) { router.push('/login'); return; } setUserId(id); }, []);

    async function loadCart() {
        if (!userId) return;
        try {
            setLoading(true);
            const data = await getCart(userId);
            setCart(data);
            setError('');
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Failed to load cart');
        } finally {
            setLoading(false);
        }
    }

    useEffect(() => {
        loadCart();
    }, [userId]);

    async function changeQuantity(menuItemId: string, quantity: number) {
        try {
            const updatedCart = await updateCartItem(
                userId,
                menuItemId,
                quantity,
            );
            setCart(updatedCart);
        } catch (err) {
            alert(err instanceof Error ? err.message : 'Update failed');
        }
    }

    async function deleteItem(menuItemId: string) {
        try {
            const updatedCart = await removeCartItem(userId, menuItemId);
            setCart(updatedCart);
        } catch (err) {
            alert(err instanceof Error ? err.message : 'Delete failed');
        }
    }

    async function deleteCart() {
        try {
            const updatedCart = await clearCart(userId);
            setCart(updatedCart);
        } catch (err) {
            alert(err instanceof Error ? err.message : 'Clear cart failed');
        }
    }

    if (loading) {
        return (
            <div className="page-container">
                <h2>Loading your cart...</h2>
            </div>
        );
    }

    if (error) {
        return (
            <div className="page-container">
                <div className="section-card">
                    <p className="error">{error}</p>
                    <button className="primary-button" onClick={loadCart}>
                        Try Again
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div className="page-container">
            <div className="row">
                <h1 className="page-title">My Shopping Cart</h1>

                <Link href="/restaurants">
                    Continue Shopping →
                </Link>
            </div>

            {!cart || cart.items.length === 0 ? (
                <div className="section-card" style={{ textAlign: 'center' }}>
                    <div style={{ fontSize: 55 }}>🛒</div>

                    <h2 className="section-title">
                        Your Cart is Empty
                    </h2>

                    <p className="muted">
                        Looks like you haven't added anything delicious yet.
                    </p>

                    <Link href="/restaurants">
                        <button className="primary-button" style={{ marginTop: 20 }}>
                            Explore Restaurants
                        </button>
                    </Link>
                </div>
            ) : (
                <>
                    <div className="section-card">
                        <h2 className="section-title">
                            Cart Items ({cart.items.length})
                        </h2>

                        {cart.items.map((item) => (
                            <div className="cart-item" key={item.menuItemId}>
                                <div>
                                    <h3 className="item-name">{item.name}</h3>

                                    <p className="item-price">
                                        {item.unitPrice} EGP per item
                                    </p>
                                </div>

                                <div className="quantity-controls">
                                    <button
                                        className="secondary-button"
                                        onClick={() =>
                                            changeQuantity(
                                                item.menuItemId,
                                                item.quantity - 1,
                                            )
                                        }
                                        disabled={item.quantity <= 1}
                                    >
                                        −
                                    </button>

                                    <strong>{item.quantity}</strong>

                                    <button
                                        className="primary-button"
                                        onClick={() =>
                                            changeQuantity(
                                                item.menuItemId,
                                                item.quantity + 1,
                                            )
                                        }
                                    >
                                        +
                                    </button>
                                </div>

                                <div>
                                    <strong>
                                        {(item.unitPrice * item.quantity).toFixed(2)} EGP
                                    </strong>

                                    <br />

                                    <button
                                        className="danger small"
                                        style={{ marginTop: 10 }}
                                        onClick={() => deleteItem(item.menuItemId)}
                                    >
                                        Remove
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>

                    <div className="total-box">
                        <div>
                            <p className="muted">Total Amount</p>

                            <p className="total-price">
                                {cart.totalPrice.toFixed(2)} EGP
                            </p>
                        </div>

                        <div className="flex gap-3">
                            <button
                                className="secondary-button"
                                onClick={deleteCart}
                            >
                                Clear Cart
                            </button>

                            <button
                                className="primary-button"
                                onClick={() => router.push('/orders')}
                            >
                                Proceed to Checkout →
                            </button>
                        </div>
                    </div>
                </>
            )}
        </div>
    );
}