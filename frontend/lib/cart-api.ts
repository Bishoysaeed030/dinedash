import { CART_API, Cart, errorMessage, authHeaders } from './order-api';

export async function getCart(userId: string): Promise<Cart> {
    const response = await fetch(`${CART_API}/cart/${userId}`, {
        cache: 'no-store',
        headers: authHeaders(),
    });

    const data = await response.json();

    if (!response.ok) {
        throw new Error(errorMessage(data));
    }

    return data;
}

export async function addToCart(
    userId: string,
    menuItemId: string,
    quantity: number,
): Promise<Cart> {
    const response = await fetch(`${CART_API}/cart/${userId}/items`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...authHeaders() },
        body: JSON.stringify({ menuItemId, quantity }),
    });

    const data = await response.json();

    if (!response.ok) {
        throw new Error(errorMessage(data));
    }

    return data;
}

export async function updateCartItem(
    userId: string,
    menuItemId: string,
    quantity: number,
): Promise<Cart> {
    const response = await fetch(
        `${CART_API}/cart/${userId}/items/${menuItemId}`,
        {
            method: 'PATCH',
            headers: {
                'Content-Type': 'application/json',
                ...authHeaders(),
            },
            body: JSON.stringify({ quantity }),
        },
    );

    const data = await response.json();

    if (!response.ok) {
        throw new Error(errorMessage(data));
    }

    return data;
}

export async function removeCartItem(
    userId: string,
    menuItemId: string,
): Promise<Cart> {
    const response = await fetch(
        `${CART_API}/cart/${userId}/items/${menuItemId}`,
        {
            method: 'DELETE',
            cache: 'no-store',
        headers: authHeaders(),
        },
    );

    const data = await response.json();

    if (!response.ok) {
        throw new Error(errorMessage(data));
    }

    return data;
}

export async function clearCart(userId: string): Promise<Cart> {
    const response = await fetch(`${CART_API}/cart/${userId}`, {
        method: 'DELETE',
        cache: 'no-store',
        headers: authHeaders(),
    });

    const data = await response.json();

    if (!response.ok) {
        throw new Error(errorMessage(data));
    }

    return data;
}