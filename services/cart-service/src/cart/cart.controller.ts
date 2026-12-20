import {
    Controller,
    Get,
    Post,
    Patch,
    Delete,
    Body,
    Param,
    UseGuards,
    ForbiddenException,
    Req,
} from '@nestjs/common';

import { CartService } from './cart.service';
import { AddToCartDto } from './dto/add-to-cart.dto';
import { UpdateCartDto } from './dto/update-cart.dto';
import { JwtAuthGuard } from '../common/jwt-auth.guard';

@Controller('cart')
@UseGuards(JwtAuthGuard)
export class CartController {
    constructor(private readonly cartService: CartService) { }

    @Get(':userId')
    getCart(@Param('userId') userId: string, @Req() req: any) {
        this.assertOwner(userId, req); return this.cartService.getCart(userId);
    }

    @Post(':userId/items')
    addItem(
        @Param('userId') userId: string,
        @Body() addToCartDto: AddToCartDto,
        @Req() req: any,
    ) {
        this.assertOwner(userId, req); return this.cartService.addItem(userId, addToCartDto);
    }

    @Patch(':userId/items/:menuItemId')
    updateQuantity(
        @Param('userId') userId: string,
        @Param('menuItemId') menuItemId: string,
        @Body() updateCartDto: UpdateCartDto,
        @Req() req: any,
    ) {
        this.assertOwner(userId, req); return this.cartService.updateQuantity(
            userId,
            menuItemId,
            updateCartDto,
        );
    }

    @Delete(':userId/items/:menuItemId')
    removeItem(
        @Param('userId') userId: string,
        @Param('menuItemId') menuItemId: string,
        @Req() req: any,
    ) {
        this.assertOwner(userId, req); return this.cartService.removeItem(userId, menuItemId);
    }

    @Delete(':userId')
    clearCart(@Param('userId') userId: string, @Req() req: any) {
        this.assertOwner(userId, req); return this.cartService.clearCart(userId);
    }

    private assertOwner(userId: string, req: any) {
        if (req.user?.role !== 'admin' && String(req.user?.sub) !== userId) throw new ForbiddenException('You can only access your own cart');
    }
}