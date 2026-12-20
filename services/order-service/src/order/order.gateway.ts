import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  MessageBody,
  ConnectedSocket,
} from '@nestjs/websockets';

import { Server, Socket } from 'socket.io';

@WebSocketGateway({
  cors: {
    origin: '*',
  },
})
export class OrderGateway {
  @WebSocketServer()
  server: Server;

  // Client joins a room for a specific order
  @SubscribeMessage('joinOrderRoom')
  handleJoinOrderRoom(
    @ConnectedSocket() client: Socket,
    @MessageBody() orderId: string,
  ) {
    client.join(`order_${orderId}`);

    return {
      event: 'joinedOrderRoom',
      data: {
        orderId,
        message: 'Successfully joined order room',
      },
    };
  }

  // Send real-time order status updates
  sendOrderUpdate(orderId: string, order: any) {
    this.server
      .to(`order_${orderId}`)
      .emit('orderStatusUpdated', order);
  }
}