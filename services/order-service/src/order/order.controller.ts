import {
    Controller,
    Get,
    Post,
    Patch,
    Param,
    Body,
    Query,
    Req,
    UseGuards,
    ForbiddenException,
} from '@nestjs/common';

import { OrderService } from './order.service';
import { CreateOrderDto } from './dto/create-order.dto';
import { UpdateOrderStatusDto } from './dto/update-order-status.dto';
import { JwtAuthGuard } from '../common/jwt-auth.guard';
import { ServiceKeyGuard } from '../common/service-key.guard';
import { ParseObjectIdPipe } from '../common/parse-object-id.pipe';

@Controller('orders')
export class OrderController {
    constructor(private readonly orderService: OrderService) { }

    // Create a new order
    @Post()
    @UseGuards(JwtAuthGuard)
    createOrder(@Body() dto: CreateOrderDto, @Req() req: any) {
        const user = req.user;
        if (!user?.sub || user.role === 'service') throw new ForbiddenException('Customer account required');
        return this.orderService.createOrder({ ...dto, userId: String(user.sub) }, req.headers.authorization);
    }

    // Admin: list every order (newest first), optionally filtered by ?status=
    @Get()
    @UseGuards(JwtAuthGuard)
    getAllOrders(@Query('status') status: string | undefined, @Req() req: any) {
        if (req.user?.role !== 'admin') throw new ForbiddenException('Only admin can list all orders');
        return this.orderService.getAllOrders(status);
    }

    // Get all orders for a user
    @Get('user/:userId')
    @UseGuards(JwtAuthGuard)
    getUserOrders(@Param('userId') userId: string, @Req() req: any) {
        if (req.user?.role !== 'admin' && String(req.user?.sub) !== userId) throw new ForbiddenException('You can only view your own orders');
        return this.orderService.getUserOrders(userId);
    }

    // Get one order by ID
    @Get(':orderId')
    @UseGuards(JwtAuthGuard)
    async getOrder(@Param('orderId', ParseObjectIdPipe) orderId: string, @Req() req: any) {
        const order = await this.orderService.getOrderById(orderId);
        if (req.user?.role !== 'admin' && String(req.user?.sub) !== String(order.userId)) throw new ForbiddenException('You can only view your own order');
        return order;
    }

    // Update order status
    @Patch(':orderId/status')
    @UseGuards(JwtAuthGuard)
    updateStatus(
        @Param('orderId', ParseObjectIdPipe) orderId: string,
        @Body() dto: UpdateOrderStatusDto,
        @Req() req: any,
    ) {
        if (req.user?.role !== 'admin') throw new ForbiddenException('Only admin can update order status');
        return this.orderService.updateOrderStatus(orderId, dto);
    }

    // Delivery Service callback (authenticated with the private service key).
    @Patch(':orderId/delivery-status')
    @UseGuards(ServiceKeyGuard)
    updateDeliveryStatus(
        @Param('orderId', ParseObjectIdPipe) orderId: string,
        @Body() dto: { deliveryId: string; status: string; driverId: string | null },
    ) {
        return this.orderService.updateDeliveryStatus(orderId, dto);
    }

    // Cancel order
    @Patch(':orderId/cancel')
    @UseGuards(JwtAuthGuard)
    async cancelOrder(@Param('orderId', ParseObjectIdPipe) orderId: string, @Req() req: any) {
        const order = await this.orderService.getOrderById(orderId);
        if (req.user?.role !== 'admin' && String(req.user?.sub) !== String(order.userId)) throw new ForbiddenException('You can only cancel your own order');
        if (req.user?.role !== 'admin' && !['pending', 'confirmed'].includes(order.status)) throw new ForbiddenException('This order can no longer be cancelled');
        return this.orderService.cancelOrder(orderId);
    }
}