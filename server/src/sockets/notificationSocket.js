import { authenticateSocket } from './socketAuth.js';
import { getUserRoom } from '../services/notification.service.js';

export function initializeNotificationSocket(io) {
  io.use(authenticateSocket);

  io.on('connection', (socket) => {
    // Strictly join ONLY the authenticated user's private room — clients cannot choose rooms
    const personalRoom = getUserRoom(socket.user.id);
    socket.join(personalRoom);
  });
}
