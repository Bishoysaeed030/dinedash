export const RESTAURANT_API =
  process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api';

export const MENU_API =
  process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api';

export const CART_API =
  process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api';

export const ORDER_API =
  process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api';

export interface Restaurant {
  _id: string;
  name: string;
  cuisine: string;
  address: string;
  phone?: string;
  imageUrl?: string;
  openingHours: string;
  isOpen: boolean;
  updatedAt: string;
}

export interface MenuItem {
  _id: string;
  restaurantId: string;
  name: string;
  description?: string;
  price: number;
  category: string;
  imageUrl?: string;
  isAvailable: boolean;
  updatedAt: string;
}

export interface CartItem {
  menuItemId: string;
  restaurantId: string;
  name: string;
  quantity: number;
  unitPrice: number;
}

export interface Cart {
  userId: string;
  items: CartItem[];
  totalPrice: number;
}

export interface OrderItem {
  menuItemId: string;
  name: string;
  quantity: number;
  unitPrice: number;
}

export interface Order {
  _id: string;
  userId: string;
  restaurantId: string;
  items: OrderItem[];
  totalPrice: number;
  status:
  | 'pending'
  | 'confirmed'
  | 'preparing'
  | 'ready'
  | 'completed'
  | 'cancelled';
  deliveryAddress: string;
  createdAt: string;
  updatedAt?: string;
}

export function authHeaders(): Record<string, string> {
  if (typeof window === 'undefined') return {};
  const token = window.localStorage.getItem('dinedash_token') || '';
  return token ? { Authorization: `Bearer ${token}` } : {};
}

export function getCurrentUserId(): string {
  if (typeof window === 'undefined') return '';
  try {
    const user = JSON.parse(window.localStorage.getItem('dinedash_user') || '{}');
    return typeof user.id === 'string' ? user.id : '';
  } catch { return ''; }
}

// Services answer with { success, data, timestamp } (TransformInterceptor); errors use Nest's default shape.
export function errorMessage(body: any): string {
  const m = body?.message;
  return Array.isArray(m) ? m.join(', ') : m || 'Request failed';
}