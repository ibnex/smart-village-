import http from 'node:http';
import { Server as SocketIOServer } from 'socket.io';
import app from './app.js';
import { env } from './config/env.js';
import { connectDatabase, disconnectDatabase } from './config/db.js';
import { initializeNotificationSocket } from './sockets/notificationSocket.js';

const httpServer = http.createServer(app);

const io = new SocketIOServer(httpServer, {
  cors: {
    origin: env.CLIENT_URL,
    credentials: true
  }
});

initializeNotificationSocket(io);
app.set('io', io);

async function startServer() {
  await connectDatabase();

  httpServer.listen(env.PORT, () => {
    console.log(`[SERVER] Smart Village API listening on http://localhost:${env.PORT} (${env.NODE_ENV})`);
  });
}

async function shutdown(signal) {
  console.log(`[SERVER] Received ${signal}. Closing gracefully...`);
  httpServer.close(async () => {
    await disconnectDatabase();
    process.exit(0);
  });
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

startServer().catch((err) => {
  console.error('[SERVER] Fatal startup error:', err.message);
  process.exit(1);
});
