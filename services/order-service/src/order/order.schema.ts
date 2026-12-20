import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type OrderDocument = HydratedDocument<Order>;

@Schema({ timestamps: true })
export class Order {
    @Prop({ required: true, index: true })
    userId: string;

    @Prop({ required: true, index: true })
    restaurantId: string;

    @Prop({
        type: [
            {
                menuItemId: { type: String, required: true },
                name: { type: String, required: true },
                quantity: { type: Number, required: true, min: 1 },
                unitPrice: { type: Number, required: true, min: 0 },
            },
        ],
        required: true,
    })
    items: {
        menuItemId: string;
        name: string;
        quantity: number;
        unitPrice: number;
    }[];

    @Prop({ required: true, min: 0 })
    totalPrice: number;

    @Prop({ min: 0, default: 0 })
    subtotal?: number;

    @Prop({ min: 0, default: 0 })
    discountAmount?: number;

    @Prop()
    couponCode?: string;

    @Prop({
        enum: ['pending', 'confirmed', 'preparing', 'ready', 'completed', 'cancelled'],
        default: 'pending',
    })
    status: string;

    @Prop({ required: true })
    deliveryAddress: string;

    @Prop() customerName?: string;
    @Prop() customerPhone?: string;
    @Prop({ min: 0, default: 0 }) deliveryFee?: number;

    @Prop() deliveryId?: string;
    @Prop() deliveryStatus?: string;
    @Prop() driverId?: string;
}

export const OrderSchema = SchemaFactory.createForClass(Order);