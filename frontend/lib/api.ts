export const RESTAURANT_API = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api';
export const MENU_API = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api';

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

// Services answer with { success, data, timestamp } (TransformInterceptor); errors use Nest's default shape.
export function errorMessage(body: any): string {
  const m = body?.message;
  return Array.isArray(m) ? m.join(', ') : m || 'Request failed';
}
