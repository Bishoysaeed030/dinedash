export class CartItemDto {
    menuItemId: string;
    restaurantId: string;
    name: string;
    quantity: number;
    unitPrice: number;
    totalPrice: number;
}

export class CartResponseDto {
    userId: string;
    items: CartItemDto[];
    totalPrice: number;
}