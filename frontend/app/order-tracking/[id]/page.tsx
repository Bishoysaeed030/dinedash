'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';

import { Order } from '../../../lib/order-api';
import { getOrderById } from '../../../lib/orders-api';
import {
    getOrderSocket,
    disconnectOrderSocket,
} from '../../../lib/order-socket';

const statuses = [
    'pending',
    'confirmed',
    'preparing',
    'ready',
    'completed',
];

const statusLabels: Record<string, string> = {
    pending: 'Order Received',
    confirmed: 'Order Confirmed',
    preparing: 'Preparing Your Food',
    ready: 'Ready for Delivery',
    completed: 'Order Completed',
};

export default function OrderTrackingPage() {
    const params = useParams();
    const orderId = params.id as string;

    const [order, setOrder] = useState<Order | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    useEffect(() => {
        let mounted = true;

        async function loadOrder() {
            try {
                const data = await getOrderById(orderId);

                if (mounted) {
                    setOrder(data);
                    setLoading(false);
                }
            } catch (err) {
                if (mounted) {
                    setError(
                        err instanceof Error ? err.message : 'Failed to load order',
                    );
                    setLoading(false);
                }
            }
        }

        loadOrder();

        const socket = getOrderSocket();

        socket.connect();

        socket.on('connect', () => {
            socket.emit('joinOrderRoom', orderId);
        });

        socket.on('orderStatusUpdated', (updatedOrder: Order) => {
            if (updatedOrder._id === orderId && mounted) {
                setOrder(updatedOrder);
            }
        });

        socket.on('connect_error', (err) => {
            console.error('WebSocket connection error:', err.message);
        });

        return () => {
            mounted = false;
            socket.off('connect');
            socket.off('orderStatusUpdated');
            socket.off('connect_error');
            disconnectOrderSocket();
        };
    }, [orderId]);

    if (loading) {
        return (
            <div className="page-container">
                <h2>Loading order tracking...</h2>
            </div>
        );
    }

    if (error || !order) {
        return (
            <div className="page-container">
                <div className="section-card">
                    <h2 className="error">
                        {error || 'Order not found'}
                    </h2>
                </div>
            </div>
        );
    }

    const currentIndex = statuses.indexOf(order.status);

    return (
        <div className="page-container">
            <h1 className="page-title">Track Your Order</h1>

            <section className="section-card">
                <div className="row">
                    <h2 className="section-title">
                        Order #{order._id.slice(-6)}
                    </h2>

                    <span className="status-badge">
                        {order.status.toUpperCase()}
                    </span>
                </div>

                <div className="grid">
                    <div>
                        <p className="muted small">TOTAL AMOUNT</p>
                        <h2 className="total-price">
                            {order.totalPrice} EGP
                        </h2>
                    </div>

                    <div>
                        <p className="muted small">DELIVERY ADDRESS</p>
                        <p>{order.deliveryAddress}</p>
                    </div>
                </div>
            </section>

            <section className="section-card">
                <h2 className="section-title">Order Progress</h2>

                {order.status === 'cancelled' ? (
                    <p className="error">
                        This order has been cancelled.
                    </p>
                ) : (
                    <div>
                        {statuses.map((status, index) => {
                            const completed = index <= currentIndex;

                            return (
                                <div className="tracking-step" key={status}>
                                    <div
                                        className={`tracking-circle ${completed ? 'completed' : ''
                                            }`}
                                    >
                                        {completed ? '✓' : index + 1}
                                    </div>

                                    <div>
                                        <div
                                            className={`tracking-label ${completed ? '' : 'pending'
                                                }`}
                                        >
                                            {statusLabels[status]}
                                        </div>

                                        <p className="muted small">
                                            {status.toUpperCase()}
                                        </p>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}

                <p className="muted small" style={{ marginTop: 20 }}>
                    Your order status updates automatically in real time (WebSocket).
                </p>
            </section>
            <p className="row" style={{ justifyContent: 'flex-start', gap: 20 }}>
                <Link href={`/track?orderId=${order._id}`}>Track the delivery</Link>
                <Link href={`/receipt/${order._id}`}>View receipt</Link>
            </p>
        </div>
    );
}