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
import { JwtService } from '@nestjs/jwt';
import { firstValueFrom } from 'rxjs';
import { isAxiosError } from 'axios';
import { createHmac, randomUUID } from 'crypto';

import { Order, OrderDocument } from './order.schema';
import { CreateOrderDto } from './dto/create-order.dto';
import { UpdateOrderStatusDto } from './dto/update-order-status.dto';
import { OrderGateway } from './order.gateway';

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
export class OrderService {
    constructor(
        @InjectModel(Order.name)
        private readonly orderModel: Model<OrderDocument>,

        private readonly httpService: HttpService,
        private readonly configService: ConfigService,
        private readonly orderGateway: OrderGateway,
        private readonly jwt: JwtService,
    ) { }

    private async getMenuItem(
        menuItemId: string,
    ): Promise<MenuItemResponse> {
        const menuServiceUrl = this.configService.get<string>(
            'MENU_SERVICE_URL',
            'http://localhost:3002',
        );

        const url = menuServiceUrl + '/menu-items/' + menuItemId;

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

    async createOrder(dto: CreateOrderDto, authorization?: string) {
        if (!dto.items || dto.items.length === 0) {
            throw new BadRequestException(
                'Order must contain at least one item',
            );
        }

        const menuItems = await Promise.all(
            dto.items.map((item) => this.getMenuItem(item.menuItemId)),
        );

        const restaurantId = menuItems[0].restaurantId;

        for (const item of menuItems) {
            if (!item.isAvailable) {
                throw new BadRequestException(
                    item.name + ' is not available',
                );
            }
        }

        for (const item of menuItems) {
            if (item.restaurantId !== restaurantId) {
                throw new BadRequestException(
                    'All order items must belong to the same restaurant',
                );
            }
        }

        const orderItems = dto.items.map((dtoItem) => {
            const menuItem = menuItems.find(
                (item) => item._id === dtoItem.menuItemId,
            );

            if (!menuItem) {
                throw new NotFoundException('Menu item not found');
            }

            return {
                menuItemId: menuItem._id,
                name: menuItem.name,
                quantity: dtoItem.quantity,
                unitPrice: menuItem.price,
            };
        });

        const subtotal = Math.round(orderItems.reduce(
            (total, item) => total + item.quantity * item.unitPrice,
            0,
        ) * 100) / 100;
        let discountAmount = 0;
        let totalPrice = subtotal;
        if (dto.couponCode?.trim()) {
            if (!authorization) throw new BadRequestException('Sign in again to apply a coupon');
            const promotionUrl = this.configService.get<string>('PROMOTION_SERVICE_URL', 'http://localhost:3011');
            try {
                const validation = await firstValueFrom(this.httpService.post(
                    `${promotionUrl}/api/coupons/validate`,
                    { code: dto.couponCode.trim().toUpperCase(), restaurantId, subtotal },
                    { headers: { Authorization: authorization }, timeout: 5000 },
                ));
                const result = validation.data?.data ?? validation.data;
                if (!result?.valid) throw new BadRequestException(result?.reason || 'Coupon is not valid');
                discountAmount = Number(result.discountAmount) || 0;
                totalPrice = Number(result.finalTotal);
                if (!Number.isFinite(totalPrice) || totalPrice < 0 || totalPrice > subtotal) throw new BadRequestException('Invalid coupon calculation');
            } catch (error: unknown) {
                if (error instanceof BadRequestException) throw error;
                if (isAxiosError(error) && error.response?.data?.message) {
                    throw new BadRequestException(error.response.data.message);
                }
                throw new BadGatewayException('Could not validate coupon with Promotion Service');
            }
        }

        const order = await this.orderModel.create({
            userId: dto.userId,
            restaurantId,
            items: orderItems,
            subtotal,
            discountAmount,
            couponCode: dto.couponCode?.trim().toUpperCase() || undefined,
            totalPrice,
            status: 'pending',
            deliveryAddress: dto.deliveryAddress,
            customerName: dto.customerName || dto.userId,
            customerPhone: dto.customerPhone || 'Not provided',
            deliveryFee: dto.deliveryFee ?? 0,
        });

        if (dto.couponCode) {
            void this.emitOrderWebhook(
                this.configService.get<string>('PROMOTION_SERVICE_WEBHOOK_URL') || 'http://localhost:3011/api/webhooks/orders',
                'order.created',
                order,
            );
        }
        return order;
    }

    async getAllOrders(status?: string) {
        const filter: Record<string, unknown> = {};
        if (status) filter.status = status;
        return this.orderModel.find(filter).sort({ createdAt: -1 }).limit(200).exec();
    }

    async getUserOrders(userId: string) {
        return this.orderModel
            .find({ userId })
            .sort({ createdAt: -1 })
            .exec();
    }

    async getOrderById(orderId: string) {
        const order = await this.orderModel.findById(orderId).exec();

        if (!order) {
            throw new NotFoundException('Order not found');
        }

        return order;
    }

    private async createDeliveryForOrder(order: OrderDocument): Promise<void> {
        const baseUrl = this.configService.get<string>('DELIVERY_SERVICE_URL') || 'http://localhost:3008';
        const serviceToken = this.jwt.sign(
            { sub: 'order-service', role: 'service' },
            { expiresIn: '2m' },
        );
        try {
            const response = await firstValueFrom(this.httpService.post(
                `${baseUrl}/deliveries`,
                {
                    orderId: String(order._id),
                    customerId: order.userId,
                    customerName: order.customerName || order.userId,
                    customerPhone: order.customerPhone || 'Not provided',
                    deliveryAddress: order.deliveryAddress,
                    deliveryFee: order.deliveryFee ?? 0,
                },
                { headers: { Authorization: `Bearer ${serviceToken}` }, timeout: 5000 },
            ));
            const deliveryId = response.data?._id ?? response.data?.id;
            if (deliveryId) {
                await this.orderModel.updateOne(
                    { _id: order._id, deliveryId: { $exists: false } },
                    { $set: { deliveryId: String(deliveryId), deliveryStatus: 'pending' } },
                ).exec();
            }
        } catch (error) {
            console.warn('Could not create Delivery for confirmed order:', error instanceof Error ? error.message : error);
        }
    }

    async updateOrderStatus(
        orderId: string,
        dto: UpdateOrderStatusDto,
    ) {
        let order = await this.orderModel
            .findByIdAndUpdate(
                orderId,
                { status: dto.status },
                { new: true, runValidators: true },
            )
            .exec();

        if (!order) {
            throw new NotFoundException('Order not found');
        }

        if (dto.status === 'confirmed' && !order.deliveryId) {
            await this.createDeliveryForOrder(order);
            order = await this.orderModel.findById(orderId).exec() || order;
        }

        this.orderGateway.sendOrderUpdate(orderId, order);
        if (dto.status === 'completed') {
            void this.emitOrderWebhook(
                this.configService.get<string>('REVIEW_SERVICE_WEBHOOK_URL') || 'http://localhost:3010/api/webhooks/orders',
                'order.completed',
                order,
            );
        }
        if (dto.status === 'cancelled') {
            void this.emitOrderWebhook(
                this.configService.get<string>('PROMOTION_SERVICE_WEBHOOK_URL') || 'http://localhost:3011/api/webhooks/orders',
                'order.cancelled',
                order,
            );
        }

        return order;
    }

    async updateDeliveryStatus(
        orderId: string,
        dto: { deliveryId: string; status: string; driverId: string | null },
    ) {
        const order = await this.orderModel.findByIdAndUpdate(
            orderId,
            { $set: { deliveryId: dto.deliveryId, deliveryStatus: dto.status, driverId: dto.driverId } },
            { new: true, runValidators: true },
        ).exec();
        if (!order) throw new NotFoundException('Order not found');

        // A delivered delivery completes the order automatically. The status filter makes this
        // atomic, so the order.completed webhook (review eligibility) fires only once.
        if (dto.status === 'delivered') {
            const completed = await this.orderModel.findOneAndUpdate(
                { _id: orderId, status: { $nin: ['completed', 'cancelled'] } },
                { $set: { status: 'completed' } },
                { new: true },
            ).exec();
            if (completed) {
                this.orderGateway.sendOrderUpdate(orderId, completed);
                void this.emitOrderWebhook(
                    this.configService.get<string>('REVIEW_SERVICE_WEBHOOK_URL') || 'http://localhost:3010/api/webhooks/orders',
                    'order.completed',
                    completed,
                );
                return completed;
            }
        }

        this.orderGateway.sendOrderUpdate(orderId, order);
        return order;
    }

    private async emitOrderWebhook(
        serviceUrl: string | undefined,
        type: 'order.created' | 'order.completed' | 'order.cancelled',
        order: any,
    ) {
        const secret = this.configService.get<string>('WEBHOOK_SECRET');
        if (!serviceUrl || !secret) return;
        const event = {
            id: randomUUID(),
            type,
            createdAt: new Date().toISOString(),
            source: 'order-service',
            data: type === 'order.cancelled'
                ? { orderId: String(order._id) }
                : type === 'order.created'
                    ? { orderId: String(order._id), userId: order.userId, restaurantId: order.restaurantId, couponCode: order.couponCode, discountAmount: order.discountAmount }
                    : { orderId: String(order._id), userId: order.userId, restaurantId: order.restaurantId },
        };
        const body = JSON.stringify(event);
        const signature = createHmac('sha256', secret).update(body).digest('hex');
        try {
            await firstValueFrom(this.httpService.post(
                serviceUrl,
                event,
                { headers: { 'X-DineDash-Signature': `sha256=${signature}`, 'X-DineDash-Event-Id': event.id }, timeout: 4000 },
            ));
        } catch (error) {
            // Webhook delivery is best-effort; order state remains saved.
            console.warn(`Order webhook ${type} failed:`, error instanceof Error ? error.message : error);
        }
    }

    async cancelOrder(orderId: string) {
        const order = await this.orderModel.findById(orderId).exec();

        if (!order) {
            throw new NotFoundException('Order not found');
        }

        if (order.status === 'completed' || order.status === 'cancelled') {
            throw new BadRequestException(
                'This order cannot be cancelled',
            );
        }

        order.status = 'cancelled';

        await order.save();

        this.orderGateway.sendOrderUpdate(orderId, order);
        void this.emitOrderWebhook(
            this.configService.get<string>('PROMOTION_SERVICE_WEBHOOK_URL') || 'http://localhost:3011/api/webhooks/orders',
            'order.cancelled',
            order,
        );

        return order;
    }
}