// Server-side (SSR / ISR / SSG) base URLs. Point them to the API Gateway in production.
export const DELIVERY_API = process.env.API_URL ?? process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000/api';
export const DRIVER_API = process.env.API_URL ?? process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000/api';

export interface Delivery {
  _id: string;
  orderId: string;
  customerName: string;
  deliveryAddress: string;
  driverId: string | null;
  status: string;
  deliveryFee: number;
  createdAt?: string;
}

export interface Driver {
  _id: string;
  name: string;
  phone: string;
  vehicleType: string;
  vehicleNumber: string;
  isAvailable: boolean;
  currentDeliveryId: string | null;
}
