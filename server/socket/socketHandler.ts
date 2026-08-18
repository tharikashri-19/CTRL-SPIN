import { Server as SocketIOServer } from 'socket.io';

let ioInstance: SocketIOServer | null = null;

export function initSocketIO(io: SocketIOServer) {
  ioInstance = io;

  io.on('connection', (socket) => {
    console.log(`[Socket.IO] Client connected: ${socket.id}`);

    socket.on('disconnect', () => {
      console.log(`[Socket.IO] Client disconnected: ${socket.id}`);
    });
  });

  console.log('[Socket.IO] Initialized.');
}

export function broadcastEvent(eventName: string, payload: any) {
  if (ioInstance) {
    ioInstance.emit(eventName, payload);
    console.log(`[Socket.IO] Broadcast event "${eventName}"`, payload);
  }
}
