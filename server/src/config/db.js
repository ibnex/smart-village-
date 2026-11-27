import mongoose from 'mongoose';
import { env } from './env.js';

const READY_STATES = {
  0: 'disconnected',
  1: 'connected',
  2: 'connecting',
  3: 'disconnecting'
};

export async function connectDatabase() {
  if (!env.hasMongoUri) {
    console.warn('[DB] MONGODB_URI not configured yet; running without active MongoDB connection.');
    return { connected: false, status: 'not_configured' };
  }

  mongoose.set('strictQuery', true);

  try {
    await mongoose.connect(env.MONGODB_URI, {
      serverSelectionTimeoutMS: 8000
    });
    console.log('[DB] MongoDB connection established successfully.');
    return { connected: true, status: 'connected' };
  } catch (error) {
    // Never log connection string or credentials
    console.error('[DB] Failed to connect to MongoDB:', error.message);
    if (env.isProd) {
      throw error;
    }
    return { connected: false, status: 'error' };
  }
}

export async function disconnectDatabase() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
}

export function getDatabaseStatus() {
  if (!env.hasMongoUri) return 'not_configured';
  return READY_STATES[mongoose.connection.readyState] || 'unknown';
}
