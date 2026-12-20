import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type CartDocument = HydratedDocument<Cart>;

@Schema({ timestamps: true })
export class Cart {
    @Prop({ required: true, unique: true })
    userId: string;

    @Prop({
        type: [
            {
                menuItemId: { type: String, required: true },
                restaurantId: { type: String, required: true },
                name: { type: String, required: true },
                quantity: { type: Number, required: true, min: 1 },
                unitPrice: { type: Number, required: true, min: 0 },
            },
        ],
        default: [],
    })
    items: {
        menuItemId: string;
        restaurantId: string;
        name: string;
        quantity: number;
        unitPrice: number;
    }[];
}

export const CartSchema = SchemaFactory.createForClass(Cart);