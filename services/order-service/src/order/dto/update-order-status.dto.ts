import { IsIn } from 'class-validator';

export class UpdateOrderStatusDto {
    @IsIn([
        'pending',
        'confirmed',
        'preparing',
        'ready',
        'completed',
        'cancelled',
    ])
    status: string;
}