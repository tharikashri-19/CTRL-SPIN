import { io, Socket } from 'socket.io-client';

let socket: Socket | null = null;

export function getSocket(): Socket {
  if (!socket) {
    socket = io(window.location.origin, {
      reconnectionAttempts: 10,
      reconnectionDelay: 1000,
      transports: ['websocket', 'polling']
    });

    socket.on('connect', () => {
      console.log('[Socket.IO Client] Connected to server.');
    });

    socket.on('disconnect', () => {
      console.log('[Socket.IO Client] Disconnected from server.');
    });
  }
  return socket;
}
