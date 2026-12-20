import { io, Socket } from 'socket.io-client';

const ORDER_API =
    process.env.NEXT_PUBLIC_API_ORIGIN || 'http://localhost:4000';

let socket: Socket | null = null;

export function getOrderSocket(): Socket {
    if (!socket) {
        socket = io(ORDER_API, {
            autoConnect: false,
            transports: ['websocket', 'polling'],
        });
    }

    return socket;
}

export function disconnectOrderSocket(): void {
    if (socket) {
        socket.disconnect();
        socket = null;
    }
}