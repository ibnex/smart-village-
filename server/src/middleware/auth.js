import { User } from '../models/User.js';
import { AppError } from '../utils/AppError.js';
import { OFFICER_ACCOUNT_STATUSES, ROLES } from '../utils/enums.js';
import { verifyAccessToken } from '../utils/tokens.js';

export async function requireAuth(req, _res, next) {
  try {
    const authHeader = req.headers.authorization || '';
    if (!authHeader.startsWith('Bearer ')) {
      return next(new AppError(401, 'UNAUTHORIZED', 'Authentication token is required.'));
    }

    const token = authHeader.slice(7).trim();
    if (!token) {
      return next(new AppError(401, 'UNAUTHORIZED', 'Authentication token is required.'));
    }

    let decoded;
    try {
      decoded = verifyAccessToken(token);
    } catch {
      return next(new AppError(401, 'INVALID_TOKEN', 'Authentication token is invalid or expired.'));
    }

    // Always derive live role, approval status, and villageId from MongoDB (never trust client or stale claims)
    const user = await User.findById(decoded.sub);
    if (!user) {
      return next(new AppError(401, 'UNAUTHORIZED', 'Authenticated user no longer exists.'));
    }

    req.user = user.toSafeProfile();
    req.userDoc = user;
    return next();
  } catch (err) {
    return next(err);
  }
}

export function requireRole(...allowedRoles) {
  return (req, _res, next) => {
    if (!req.user) {
      return next(new AppError(401, 'UNAUTHORIZED', 'Authentication is required.'));
    }
    if (!allowedRoles.includes(req.user.role)) {
      return next(new AppError(403, 'FORBIDDEN', 'You do not have permission to perform this action.'));
    }
    return next();
  };
}

export function requireApprovedOfficer(req, _res, next) {
  if (!req.user) {
    return next(new AppError(401, 'UNAUTHORIZED', 'Authentication is required.'));
  }
  if (req.user.role !== ROLES.OFFICER) {
    return next(new AppError(403, 'FORBIDDEN', 'Village Officer access is required.'));
  }
  if (req.user.accountStatus !== OFFICER_ACCOUNT_STATUSES.APPROVED || !req.user.villageId) {
    return next(
      new AppError(
        403,
        'OFFICER_NOT_APPROVED',
        'Your Village Officer account must be approved by the Super Admin before accessing this resource.'
      )
    );
  }
  return next();
}

export function requireVillageScopedUser(req, _res, next) {
  if (!req.user) {
    return next(new AppError(401, 'UNAUTHORIZED', 'Authentication is required.'));
  }

  if (req.user.role === ROLES.CITIZEN && req.user.villageId) {
    return next();
  }

  if (
    req.user.role === ROLES.OFFICER &&
    req.user.accountStatus === OFFICER_ACCOUNT_STATUSES.APPROVED &&
    req.user.villageId
  ) {
    return next();
  }

  return next(
    new AppError(403, 'FORBIDDEN', 'This resource is restricted to village citizens and approved village officers.')
  );
}
