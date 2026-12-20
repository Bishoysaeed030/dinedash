export class OrderItemResponseDto {
    menuItemId: string;
    name: string;
    quantity: number;
    unitPrice: number;
    totalPrice: number;
}

export class OrderResponseDto {
    _id: string;
    userId: string;
    restaurantId: string;
    items: OrderItemResponseDto[];
    totalPrice: number;
    status: string;
    deliveryAddress: string;
    createdAt: Date;
}