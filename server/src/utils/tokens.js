import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';

// Ephemeral per-process fallback ONLY for local dev/test when .env secrets aren't populated yet.
// Production enforces explicit env secrets in config/env.js at startup.
const devEphemeralAccessSecret = crypto.randomBytes(32).toString('hex');
const devEphemeralRefreshSecret = crypto.randomBytes(32).toString('hex');

function getAccessSecret() {
  if (env.JWT_ACCESS_SECRET && !env.JWT_ACCESS_SECRET.includes('your_')) {
    return env.JWT_ACCESS_SECRET;
  }
  if (env.isProd) throw new Error('JWT_ACCESS_SECRET is required in production.');
  return devEphemeralAccessSecret;
}

function getRefreshSecret() {
  if (env.JWT_REFRESH_SECRET && !env.JWT_REFRESH_SECRET.includes('your_')) {
    return env.JWT_REFRESH_SECRET;
  }
  if (env.isProd) throw new Error('JWT_REFRESH_SECRET is required in production.');
  return devEphemeralRefreshSecret;
}

export function signAccessToken(user) {
  return jwt.sign(
    {
      sub: String(user._id || user.id),
      role: user.role
    },
    getAccessSecret(),
    { expiresIn: env.JWT_ACCESS_EXPIRES_IN }
  );
}

export function signRefreshToken(user) {
  return jwt.sign(
    {
      sub: String(user._id || user.id),
      role: user.role,
      jti: crypto.randomUUID()
    },
    getRefreshSecret(),
    { expiresIn: env.JWT_REFRESH_EXPIRES_IN }
  );
}

export function verifyAccessToken(token) {
  return jwt.verify(token, getAccessSecret());
}

export function verifyRefreshToken(token) {
  return jwt.verify(token, getRefreshSecret());
}

export function hashToken(token) {
  return crypto.createHash('sha256').update(token).digest('hex');
}

export const REFRESH_COOKIE_NAME = 'sv_refresh_token';

export function getRefreshCookieOptions() {
  return {
    httpOnly: true,
    secure: env.isProd,
    sameSite: env.isProd ? 'none' : 'lax',
    path: '/api/v1/auth',
    maxAge: 7 * 24 * 60 * 60 * 1000
  };
}
