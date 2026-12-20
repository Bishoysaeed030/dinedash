import {
    IsString,
    IsNotEmpty,
    IsArray,
    ValidateNested,
    IsInt,
    IsNumber,
    Min,
    IsOptional,
} from 'class-validator';
import { Type } from 'class-transformer';

class OrderItemDto {
    @IsString()
    @IsNotEmpty()
    menuItemId: string;

    @IsInt()
    @Min(1)
    quantity: number;
}

export class CreateOrderDto {
    @IsString()
    @IsNotEmpty()
    userId: string;

    @IsArray()
    @ValidateNested({ each: true })
    @Type(() => OrderItemDto)
    items: OrderItemDto[];

    @IsString()
    @IsNotEmpty()
    deliveryAddress: string;

    @IsOptional()
    @IsString()
    customerName?: string;

    @IsOptional()
    @IsString()
    customerPhone?: string;

    @IsOptional()
    @IsNumber()
    @Min(0)
    deliveryFee?: number;

    @IsOptional()
    @IsString()
    couponCode?: string;
}