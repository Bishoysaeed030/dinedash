import {
  Body,
  Controller,
  Get,
  Headers,
  HttpCode,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { WebhookSignatureGuard } from '../common/guards/webhook-signature.guard';
import { WebhooksService } from './webhooks.service';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { WebhookEventDto } from './dto/webhook-event.dto';

@ApiTags('Webhooks')
@Controller()
export class WebhooksController {
  constructor(private webhooks: WebhooksService) {}
  @Post('webhooks/orders')
  @HttpCode(200)
  @UseGuards(WebhookSignatureGuard)
  orders(
    @Headers('x-dinedash-event-id') eventId: string,
    @Body() body: WebhookEventDto,
  ) {
    return this.webhooks.handle(eventId, body, 'orders');
  }
  @Post('webhooks/deliveries')
  @HttpCode(200)
  @UseGuards(WebhookSignatureGuard)
  deliveries(
    @Headers('x-dinedash-event-id') eventId: string,
    @Body() body: WebhookEventDto,
  ) {
    return this.webhooks.handle(eventId, body, 'deliveries');
  }
  @Get('admin/webhooks')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin')
  @ApiBearerAuth()
  log() {
    return this.webhooks.findDeliveries();
  }
}
