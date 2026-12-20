'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

import { Order, getCurrentUserId } from '../../lib/order-api';
import { getCart, clearCart } from '../../lib/cart-api';
import { getUserOrders, createOrder } from '../../lib/orders-api';



const statusColors: Record<string, string> = {
    pending: '#d97706',
    confirmed: '#2563eb',
    preparing: '#9333ea',
    ready: '#16a34a',
    completed: '#15803d',
    cancelled: '#dc2626',
};

export default function OrdersPage() {
    const router = useRouter();

    const [userId, setUserId] = useState('');
    const [orders, setOrders] = useState<Order[]>([]);
    const [address, setAddress] = useState('');
    const [couponCode, setCouponCode] = useState('');
    const [loading, setLoading] = useState(true);
    const [placing, setPlacing] = useState(false);
    const [error, setError] = useState('');

    useEffect(() => { const id = getCurrentUserId(); if (!id) { router.push('/login'); return; } setUserId(id); }, []);

    async function loadOrders() {
        if (!userId) return;
        try {
            setLoading(true);
            const data = await getUserOrders(userId);
            setOrders(data);
            setError('');
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Failed to load orders');
        } finally {
            setLoading(false);
        }
    }

    useEffect(() => {
        loadOrders();
    }, [userId]);

    async function placeOrder() {
        if (!address.trim()) {
            setError('Please enter your delivery address.');
            return;
        }

        try {
            setPlacing(true);
            setError('');

            const cart = await getCart(userId);

            if (!cart.items.length) {
                setError('Your cart is empty. Add items before checkout.');
                return;
            }

            const newOrder = await createOrder({
                userId: userId,
                items: cart.items.map((item) => ({
                    menuItemId: item.menuItemId,
                    quantity: item.quantity,
                })),
                deliveryAddress: address.trim(),
                ...(couponCode.trim() ? { couponCode: couponCode.trim().toUpperCase() } : {}),
            });

            await clearCart(userId);

            router.push(`/order-tracking/${newOrder._id}`);
        } catch (err) {
            setError(
                err instanceof Error ? err.message : 'Could not place your order',
            );
        } finally {
            setPlacing(false);
        }
    }

    if (loading) {
        return (
            <div className="page-container">
                <h2>Loading your orders...</h2>
            </div>
        );
    }

    return (
        <div className="page-container">
            <h1 className="page-title">My Orders</h1>

            <section className="section-card">
                <h2 className="section-title">Checkout</h2>

                <p className="muted">
                    Almost there! Enter your delivery address to complete your order.
                </p>

                <label htmlFor="delivery-address">Delivery address</label>
                <textarea
                    id="delivery-address"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="Enter your full delivery address..."
                    rows={4}
                    style={{
                        width: '100%',
                        marginTop: 15,
                        padding: 14,
                        resize: 'vertical',
                    }}
                />

                <label htmlFor="coupon-code" style={{ display: 'block', marginTop: 16 }}>Coupon code (optional)</label>
                <input id="coupon-code" value={couponCode} onChange={(e) => setCouponCode(e.target.value.toUpperCase())} placeholder="e.g. DINE10" style={{ width: '100%', padding: 12, marginTop: 8 }} />

                {error && (
                    <p className="error" style={{ marginTop: 12 }}>
                        {error}
                    </p>
                )}

                <div className="row" style={{ marginTop: 18 }}>
                    <Link href="/cart">← Back to Cart</Link>

                    <button
                        className="primary-button"
                        onClick={placeOrder}
                        disabled={placing}
                    >
                        {placing ? 'Placing Order...' : 'Place Order →'}
                    </button>
                </div>
            </section>

            <div className="row">
                <h2 className="section-title">Order History</h2>

                <button
                    className="secondary-button"
                    onClick={loadOrders}
                >
                    Refresh
                </button>
            </div>

            {orders.length === 0 ? (
                <section className="section-card" style={{ textAlign: 'center' }}>
                    <div style={{ fontSize: 45 }}>📦</div>
                    <h3>No Orders Yet</h3>
                    <p className="muted">
                        Your previous orders will appear here.
                    </p>
                    <Link href="/restaurants">
                        Explore Restaurants →
                    </Link>
                </section>
            ) : (
                <div className="grid">
                    {orders.map((order) => (
                        <div className="order-card" key={order._id}>
                            <div className="row">
                                <h3>Order #{order._id.slice(-6)}</h3>

                                <span
                                    className="status-badge"
                                    style={{
                                        color: statusColors[order.status] || '#555',
                                    }}
                                >
                                    {order.status.toUpperCase()}
                                </span>
                            </div>

                            <hr style={{ margin: '15px 0', borderColor: '#eee' }} />

                            <p className="muted small">TOTAL AMOUNT</p>
                            <h2 className="total-price">
                                {order.totalPrice} EGP
                            </h2>

                            <p style={{ marginTop: 12 }}>
                                <strong>Delivery:</strong> {order.deliveryAddress}
                            </p>

                            <p style={{ marginTop: 8 }}>
                                <strong>Items:</strong> {order.items.length}
                            </p>

                            <button
                                className="primary-button"
                                style={{ marginTop: 18, width: '100%' }}
                                onClick={() =>
                                    router.push(`/order-tracking/${order._id}`)
                                }
                            >
                                Track Order →
                            </button>

                            <p className="small" style={{ marginTop: 10, textAlign: 'center' }}>
                                <Link href={`/receipt/${order._id}`}>View receipt</Link>
                            </p>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}