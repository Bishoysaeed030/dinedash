import {
    Injectable,
    NotFoundException,
    BadRequestException,
    BadGatewayException,
} from '@nestjs/common';

import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';

import { HttpService } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';
import { firstValueFrom } from 'rxjs';
import { isAxiosError } from 'axios';

import { Cart, CartDocument } from './cart.schema';
import { AddToCartDto } from './dto/add-to-cart.dto';
import { UpdateCartDto } from './dto/update-cart.dto';

interface MenuItemResponse {
    _id: string;
    name: string;
    price: number;
    restaurantId: string;
    isAvailable: boolean;
}

interface MenuApiResponse {
    success: boolean;
    data: MenuItemResponse;
    timestamp: string;
}

@Injectable()
export class CartService {
    constructor(
        @InjectModel(Cart.name)
        private readonly cartModel: Model<CartDocument>,

        private readonly httpService: HttpService,
        private readonly configService: ConfigService,
    ) { }

    // Get menu item details from Menu Service
    private async getMenuItem(
        menuItemId: string,
    ): Promise<MenuItemResponse> {
        const menuServiceUrl = this.configService.get<string>(
            'MENU_SERVICE_URL',
            'http://localhost:3002',
        );

        const url =
            menuServiceUrl + '/menu-items/' + menuItemId;

        try {
            const response = await firstValueFrom(
                this.httpService.get<MenuApiResponse>(url),
            );

            if (!response.data.success || !response.data.data) {
                throw new NotFoundException('Menu item not found');
            }

            return response.data.data;
        } catch (error: unknown) {
            if (error instanceof NotFoundException) {
                throw error;
            }

            if (isAxiosError(error) && error.response?.status === 404) {
                throw new NotFoundException('Menu item not found');
            }

            throw new BadGatewayException(
                'Could not connect to Menu Service',
            );
        }
    }

    // Get cart or create a new empty cart
    async getCart(userId: string) {
        let cart = await this.cartModel.findOne({ userId }).exec();

        if (!cart) {
            cart = await this.cartModel.create({
                userId,
                items: [],
            });
        }

        return this.formatCart(cart);
    }

    // Add item to cart
    async addItem(userId: string, dto: AddToCartDto) {
        const menuItem = await this.getMenuItem(dto.menuItemId);

        if (!menuItem.isAvailable) {
            throw new BadRequestException(
                'This menu item is not available',
            );
        }

        let cart = await this.cartModel.findOne({ userId }).exec();

        if (!cart) {
            cart = await this.cartModel.create({
                userId,
                items: [],
            });
        }

        // Prevent adding items from different restaurants
        if (
            cart.items.length > 0 &&
            cart.items[0].restaurantId !== menuItem.restaurantId
        ) {
            throw new BadRequestException(
                'You cannot add items from different restaurants to one cart',
            );
        }

        const existingItem = cart.items.find(
            (item) => item.menuItemId === dto.menuItemId,
        );

        if (existingItem) {
            existingItem.quantity += dto.quantity;
            existingItem.unitPrice = menuItem.price;
            existingItem.name = menuItem.name;
        } else {
            cart.items.push({
                menuItemId: dto.menuItemId,
                restaurantId: menuItem.restaurantId,
                name: menuItem.name,
                quantity: dto.quantity,
                unitPrice: menuItem.price,
            });
        }

        await cart.save();

        return this.formatCart(cart);
    }

    // Update item quantity
    async updateQuantity(
        userId: string,
        menuItemId: string,
        dto: UpdateCartDto,
    ) {
        const cart = await this.cartModel.findOne({ userId }).exec();

        if (!cart) {
            throw new NotFoundException('Cart not found');
        }

        const item = cart.items.find(
            (cartItem) => cartItem.menuItemId === menuItemId,
        );

        if (!item) {
            throw new NotFoundException('Item not found in cart');
        }

        item.quantity = dto.quantity;

        await cart.save();

        return this.formatCart(cart);
    }

    // Remove one item from cart
    async removeItem(userId: string, menuItemId: string) {
        const cart = await this.cartModel.findOne({ userId }).exec();

        if (!cart) {
            throw new NotFoundException('Cart not found');
        }

        cart.items = cart.items.filter(
            (item) => item.menuItemId !== menuItemId,
        ) as typeof cart.items;

        await cart.save();

        return this.formatCart(cart);
    }

    // Clear entire cart
    async clearCart(userId: string) {
        const cart = await this.cartModel.findOne({ userId }).exec();

        if (!cart) {
            return {
                userId,
                items: [],
                totalPrice: 0,
            };
        }

        cart.items = [];
        await cart.save();

        return this.formatCart(cart);
    }

    // Format cart response and calculate total price
    private formatCart(cart: CartDocument) {
        const items = cart.items.map((item) => ({
            menuItemId: item.menuItemId,
            restaurantId: item.restaurantId,
            name: item.name,
            quantity: item.quantity,
            unitPrice: item.unitPrice,
            totalPrice: item.quantity * item.unitPrice,
        }));

        return {
            userId: cart.userId,
            items,
            totalPrice: items.reduce(
                (sum, item) => sum + item.totalPrice,
                0,
            ),
        };
    }
}