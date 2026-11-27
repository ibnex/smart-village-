import bcrypt from 'bcrypt';
import { User } from '../models/User.js';
import { locationDirectoryService } from '../services/locationDirectory.service.js';
import { AppError } from '../utils/AppError.js';
import { OFFICER_ACCOUNT_STATUSES, ROLES } from '../utils/enums.js';
import { sendSuccess } from '../utils/apiResponse.js';
import {
  REFRESH_COOKIE_NAME,
  getRefreshCookieOptions,
  hashToken,
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken
} from '../utils/tokens.js';

const BCRYPT_ROUNDS = 12;

async function buildEnrichedProfile(user) {
  const profile = user.toSafeProfile();
  const activeVillageCode = profile.villageId || profile.requestedVillageId;
  const village = activeVillageCode
    ? await locationDirectoryService.getVillageByCode(activeVillageCode).catch(() => null)
    : null;
  return { ...profile, village };
}

async function issueAuthSession(res, user) {
  const accessToken = signAccessToken(user);
  const refreshToken = signRefreshToken(user);

  user.refreshTokenHash = hashToken(refreshToken);
  await user.save();

  res.cookie(REFRESH_COOKIE_NAME, refreshToken, getRefreshCookieOptions());

  return {
    accessToken,
    user: await buildEnrichedProfile(user)
  };
}

export async function registerCitizen(req, res) {
  const { name, phone, password, villageCode, preferredLanguage } = req.body;

  const officialVillage = await locationDirectoryService.getVillageByCode(villageCode);
  if (!officialVillage) {
    throw new AppError(400, 'INVALID_VILLAGE_CODE', 'Selected village does not exist in the official LGD directory.');
  }

  const existing = await User.findOne({ phone }).lean();
  if (existing) {
    throw new AppError(409, 'PHONE_ALREADY_REGISTERED', 'This mobile number is already registered.');
  }

  const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);

  const citizen = await User.create({
    name,
    phone,
    passwordHash,
    role: ROLES.CITIZEN,
    villageId: officialVillage.village_code,
    requestedVillageId: null,
    accountStatus: null,
    preferredLanguage
  });

  const session = await issueAuthSession(res, citizen);

  return sendSuccess(res, {
    statusCode: 201,
    message: 'Citizen registration successful.',
    data: session
  });
}

export async function registerOfficer(req, res) {
  const { name, phone, password, requestedVillageCode, preferredLanguage } = req.body;

  const officialVillage = await locationDirectoryService.getVillageByCode(requestedVillageCode);
  if (!officialVillage) {
    throw new AppError(400, 'INVALID_VILLAGE_CODE', 'Requested village does not exist in the official LGD directory.');
  }

  const existing = await User.findOne({ phone }).lean();
  if (existing) {
    throw new AppError(
      409,
      'PHONE_ALREADY_REGISTERED',
      'This mobile number is already registered. If your officer application was rejected, sign in to reapply.'
    );
  }

  const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);

  const officer = await User.create({
    name,
    phone,
    passwordHash,
    role: ROLES.OFFICER,
    villageId: null,
    requestedVillageId: officialVillage.village_code,
    accountStatus: OFFICER_ACCOUNT_STATUSES.PENDING,
    preferredLanguage
  });

  const session = await issueAuthSession(res, officer);

  return sendSuccess(res, {
    statusCode: 201,
    message: 'Officer registration submitted and awaiting Super Admin approval.',
    data: session
  });
}

export async function reapplyOfficer(req, res) {
  const user = req.userDoc;
  if (user.role !== ROLES.OFFICER) {
    throw new AppError(403, 'FORBIDDEN', 'Only Village Officer accounts can reapply.');
  }
  if (user.accountStatus !== OFFICER_ACCOUNT_STATUSES.REJECTED) {
    throw new AppError(
      400,
      'REAPPLY_NOT_ALLOWED',
      'Only rejected officer applications can be resubmitted.'
    );
  }

  const officialVillage = await locationDirectoryService.getVillageByCode(req.body.requestedVillageCode);
  if (!officialVillage) {
    throw new AppError(400, 'INVALID_VILLAGE_CODE', 'Requested village does not exist in the official LGD directory.');
  }

  user.requestedVillageId = officialVillage.village_code;
  user.villageId = null;
  user.accountStatus = OFFICER_ACCOUNT_STATUSES.PENDING;
  user.rejectionReason = '';
  user.reviewedBy = null;
  user.reviewedAt = null;
  await user.save();

  return sendSuccess(res, {
    message: 'Officer application resubmitted for Super Admin review.',
    data: { user: await buildEnrichedProfile(user) }
  });
}

export async function login(req, res) {
  const { phone, password, expectedRole } = req.body;

  const user = await User.findOne({ phone }).select('+passwordHash +refreshTokenHash');
  if (!user) {
    throw new AppError(401, 'INVALID_CREDENTIALS', 'Invalid mobile number or password.');
  }

  const passwordMatches = await bcrypt.compare(password, user.passwordHash);
  if (!passwordMatches) {
    throw new AppError(401, 'INVALID_CREDENTIALS', 'Invalid mobile number or password.');
  }

  if (expectedRole && user.role !== expectedRole) {
    throw new AppError(
      403,
      'ROLE_MISMATCH',
      'This account does not match the selected login role.'
    );
  }

  const session = await issueAuthSession(res, user);

  return sendSuccess(res, {
    message: 'Login successful.',
    data: session
  });
}

export async function refreshAccessToken(req, res) {
  const incomingToken = req.cookies?.[REFRESH_COOKIE_NAME];
  if (!incomingToken) {
    throw new AppError(401, 'REFRESH_TOKEN_MISSING', 'Refresh session not found.');
  }

  let decoded;
  try {
    decoded = verifyRefreshToken(incomingToken);
  } catch {
    res.clearCookie(REFRESH_COOKIE_NAME, getRefreshCookieOptions());
    throw new AppError(401, 'REFRESH_TOKEN_INVALID', 'Refresh session is invalid or expired.');
  }

  const user = await User.findById(decoded.sub).select('+refreshTokenHash');
  if (!user || !user.refreshTokenHash || user.refreshTokenHash !== hashToken(incomingToken)) {
    res.clearCookie(REFRESH_COOKIE_NAME, getRefreshCookieOptions());
    throw new AppError(401, 'REFRESH_TOKEN_REVOKED', 'Refresh session has been revoked.');
  }

  const session = await issueAuthSession(res, user);

  return sendSuccess(res, {
    message: 'Session refreshed.',
    data: session
  });
}

export async function logout(req, res) {
  const incomingToken = req.cookies?.[REFRESH_COOKIE_NAME];
  if (req.userDoc) {
    req.userDoc.refreshTokenHash = null;
    await req.userDoc.save();
  } else if (incomingToken) {
    try {
      const decoded = verifyRefreshToken(incomingToken);
      await User.findByIdAndUpdate(decoded.sub, { refreshTokenHash: null });
    } catch {
      // Ignore expired cookie during logout
    }
  }

  res.clearCookie(REFRESH_COOKIE_NAME, getRefreshCookieOptions());

  return sendSuccess(res, {
    message: 'Logged out successfully.'
  });
}

export async function getMe(req, res) {
  return sendSuccess(res, {
    data: { user: await buildEnrichedProfile(req.userDoc) }
  });
}

export async function updateMyLanguage(req, res) {
  req.userDoc.preferredLanguage = req.body.preferredLanguage;
  await req.userDoc.save();

  return sendSuccess(res, {
    message: 'Preferred language updated.',
    data: { user: await buildEnrichedProfile(req.userDoc) }
  });
}

export async function changeMyPassword(req, res) {
  const { currentPassword, newPassword } = req.body;
  const user = await User.findById(req.user.id).select('+passwordHash +refreshTokenHash');
  if (!user) {
    throw new AppError(401, 'UNAUTHORIZED', 'User account not found.');
  }

  const validCurrent = await bcrypt.compare(currentPassword, user.passwordHash);
  if (!validCurrent) {
    throw new AppError(401, 'INVALID_CURRENT_PASSWORD', 'Current password is incorrect.');
  }

  user.passwordHash = await bcrypt.hash(newPassword, BCRYPT_ROUNDS);
  const session = await issueAuthSession(res, user);

  return sendSuccess(res, {
    message: 'Password updated successfully.',
    data: session
  });
}
