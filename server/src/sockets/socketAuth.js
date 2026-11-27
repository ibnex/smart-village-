import { User } from '../models/User.js';
import { verifyAccessToken } from '../utils/tokens.js';

export async function authenticateSocket(socket, next) {
  try {
    const authToken =
      socket.handshake?.auth?.token ||
      (socket.handshake?.headers?.authorization?.startsWith('Bearer ')
        ? socket.handshake.headers.authorization.slice(7).trim()
        : '');

    if (!authToken) {
      return next(new Error('UNAUTHORIZED'));
    }

    let decoded;
    try {
      decoded = verifyAccessToken(authToken);
    } catch {
      return next(new Error('INVALID_TOKEN'));
    }

    const user = await User.findById(decoded.sub);
    if (!user) {
      return next(new Error('UNAUTHORIZED'));
    }

    socket.user = user.toSafeProfile();
    return next();
  } catch {
    return next(new Error('AUTH_ERROR'));
  }
}
