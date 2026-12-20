import { BadRequestException } from '@nestjs/common';
import { ApiProperty } from '@nestjs/swagger';
import { plainToInstance } from 'class-transformer';
import {
  IsDateString,
  IsNotEmpty,
  IsObject,
  IsString,
  validate,
} from 'class-validator';

export class WebhookEventDto {
  @ApiProperty({ example: 'evt_8fcd9b' })
  @IsString()
  @IsNotEmpty()
  id!: string;

  @ApiProperty({ example: 'order.completed' })
  @IsString()
  @IsNotEmpty()
  type!: string;

  @ApiProperty({ example: '2026-12-18T12:00:00.000Z' })
  @IsDateString()
  createdAt!: string;

  @ApiProperty({ example: 'order-service' })
  @IsString()
  @IsNotEmpty()
  source!: string;

  @ApiProperty({ type: 'object', additionalProperties: true })
  @IsObject()
  data!: Record<string, unknown>;
}

class OrderEligibilityDataDto {
  @IsString() @IsNotEmpty() orderId!: string;
  @IsString() @IsNotEmpty() userId!: string;
  @IsString() @IsNotEmpty() restaurantId!: string;
}

class OrderCancellationDataDto {
  @IsString() @IsNotEmpty() orderId!: string;
}

export async function validateReviewWebhookData(
  event: WebhookEventDto,
  channel: 'orders' | 'deliveries',
): Promise<void> {
  let dataType: new () => object;
  let allowedTypes: string[];
  let expectedSource: string;

  if (channel === 'orders') {
    dataType =
      event.type === 'order.cancelled'
        ? OrderCancellationDataDto
        : OrderEligibilityDataDto;
    allowedTypes = ['order.created', 'order.completed', 'order.cancelled'];
    expectedSource = 'order-service';
  } else {
    dataType = OrderEligibilityDataDto;
    allowedTypes = ['delivery.delivered'];
    expectedSource = 'delivery-service';
  }

  if (!allowedTypes.includes(event.type))
    throw new BadRequestException(
      `Unsupported ${channel} webhook event: ${event.type}`,
    );
  if (event.source !== expectedSource)
    throw new BadRequestException(`Expected webhook source ${expectedSource}`);

  const data = plainToInstance(dataType, event.data);
  const errors = await validate(data, {
    whitelist: true,
    forbidNonWhitelisted: true,
  });
  if (errors.length) {
    const messages = errors.flatMap((error) =>
      Object.values(error.constraints ?? {}),
    );
    throw new BadRequestException(messages);
  }
}
