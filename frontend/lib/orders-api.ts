import { ORDER_API, Order, errorMessage, authHeaders } from './order-api';

export interface CreateOrderData {
    userId: string;
    items: {
        menuItemId: string;
        quantity: number;
    }[];
    deliveryAddress: string;
    couponCode?: string;
}

export async function createOrder(
    orderData: CreateOrderData,
): Promise<Order> {
    const response = await fetch(`${ORDER_API}/orders`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...authHeaders() },
        body: JSON.stringify(orderData),
    });

    const data = await response.json();

    if (!response.ok) {
        throw new Error(errorMessage(data));
    }

    return data;
}

export async function getUserOrders(
    userId: string,
): Promise<Order[]> {
    const response = await fetch(
        `${ORDER_API}/orders/user/${userId}`,
        { cache: 'no-store', headers: authHeaders() },
    );

    const data = await response.json();

    if (!response.ok) {
        throw new Error(errorMessage(data));
    }

    return data;
}

export async function getOrderById(
    orderId: string,
): Promise<Order> {
    const response = await fetch(`${ORDER_API}/orders/${orderId}`, {
        cache: 'no-store',
        headers: authHeaders(),
    });

    const data = await response.json();

    if (!response.ok) {
        throw new Error(errorMessage(data));
    }

    return data;
}

export async function updateOrderStatus(
    orderId: string,
    status: Order['status'],
): Promise<Order> {
    const response = await fetch(
        `${ORDER_API}/orders/${orderId}/status`,
        {
            method: 'PATCH',
            headers: {
                'Content-Type': 'application/json',
                ...authHeaders(),
            },
            body: JSON.stringify({ status }),
        },
    );

    const data = await response.json();

    if (!response.ok) {
        throw new Error(errorMessage(data));
    }

    return data;
}

export async function cancelOrder(
    orderId: string,
): Promise<Order> {
    const response = await fetch(
        `${ORDER_API}/orders/${orderId}/cancel`,
        {
            method: 'PATCH',
            headers: authHeaders(),
        },
    );

    const data = await response.json();

    if (!response.ok) {
        throw new Error(errorMessage(data));
    }

    return data;
}