import test from 'node:test';
import assert from 'node:assert/strict';
import bcrypt from 'bcrypt';
import { User } from '../models/User.js';
import { Complaint } from '../models/Complaint.js';
import { Project } from '../models/Project.js';
import { Notification } from '../models/Notification.js';
import { StatisticCorrection } from '../models/StatisticCorrection.js';
import { isValidIndianPhone, normalizeIndianPhone } from '../utils/phone.js';
import { hashToken, signAccessToken, signRefreshToken, verifyAccessToken, verifyRefreshToken } from '../utils/tokens.js';
import {
  registerCitizenSchema,
  registerOfficerSchema,
  loginSchema,
  officerReapplySchema
} from '../validators/auth.validator.js';
import { rejectOfficerSchema } from '../validators/admin.validator.js';
import { requireApprovedOfficer, requireRole, requireVillageScopedUser } from '../middleware/auth.js';
import { ROLES, OFFICER_ACCOUNT_STATUSES } from '../utils/enums.js';
import * as authController from '../controllers/auth.controller.js';
import * as adminController from '../controllers/admin.controller.js';

function runMiddleware(mw, req) {
  return new Promise((resolve) => {
    mw(req, {}, (err) => resolve(err || null));
  });
}

function createMockRes() {
  return {
    statusCode: 200,
    body: null,
    cookies: {},
    clearedCookies: [],
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    },
    cookie(name, value, opts) {
      this.cookies[name] = { value, opts };
      return this;
    },
    clearCookie(name) {
      this.clearedCookies.push(name);
      return this;
    }
  };
}

test('Phone normalization handles +91, leading 0, spaces, and rejects invalid numbers', () => {
  assert.equal(normalizeIndianPhone('+91 98450-11122'), '9845011122');
  assert.equal(normalizeIndianPhone('09845011122'), '9845011122');
  assert.equal(isValidIndianPhone('9845011122'), true);
  assert.equal(isValidIndianPhone('1234567890'), false);
  assert.equal(isValidIndianPhone('98450'), false);
});

test('User schema enforces security invariants and partial unique approved-officer-per-village index', () => {
  assert.equal(User.schema.path('phoneVerified'), undefined, 'Must not include false phoneVerified field');
  assert.equal(User.schema.path('passwordHash').options.select, false, 'passwordHash must be hidden by default');
  assert.equal(User.schema.path('refreshTokenHash').options.select, false, 'refreshTokenHash must be hidden');

  const indexes = User.schema.indexes();
  const officerUniqueIdx = indexes.find(([, opts]) => opts?.name === 'unique_approved_officer_per_village');
  assert.ok(officerUniqueIdx, 'Partial unique index for one approved officer per village must exist');
  assert.equal(officerUniqueIdx[1].unique, true);
  assert.deepEqual(officerUniqueIdx[1].partialFilterExpression, {
    role: ROLES.OFFICER,
    accountStatus: OFFICER_ACCOUNT_STATUSES.APPROVED,
    villageId: { $type: 'string' }
  });
});

test('All 5 Mongoose models validate canonical enums cleanly', () => {
  const cmp = new Complaint({
    complaintNumber: 'CMP-2026-000001',
    villageId: '614203',
    citizenId: '507f1f77bcf86cd799439011',
    citizenNameSnapshot: 'Ananya Rao',
    citizenPhoneSnapshot: '9845011122',
    category: 'WATER_SUPPLY',
    description: 'Pipeline burst near primary school gate.',
    visibility: 'private'
  });
  assert.equal(cmp.validateSync(), undefined);
  assert.equal(cmp.status, 'SUBMITTED');
  assert.equal(cmp.isDeleted, false);

  const prj = new Project({
    villageId: '614203',
    officerId: '507f1f77bcf86cd799439012',
    officerName: 'Ramesh Gowda',
    projectName: 'Solar Street Light Installation',
    category: 'ENERGY',
    description: 'Installing 25 solar LED lamps across Ward 2.',
    budget: 500000,
    startDate: new Date('2026-12-01'),
    expectedEndDate: new Date('2027-02-01')
  });
  assert.equal(prj.validateSync(), undefined);
  assert.equal(prj.progress, 0);
  assert.equal(prj.status, 'PLANNED');

  const notif = new Notification({
    recipientId: '507f1f77bcf86cd799439011',
    villageId: '614203',
    type: 'COMPLAINT_STATUS_UPDATED',
    titleKey: 'notifications.complaintStatusUpdated.title',
    messageKey: 'notifications.complaintStatusUpdated.body',
    entityType: 'complaint',
    entityId: '507f1f77bcf86cd799439013'
  });
  assert.equal(notif.validateSync(), undefined);

  const cor = new StatisticCorrection({
    villageId: '614203',
    fieldName: 'schoolsCount',
    originalValue: 4,
    previousValue: 4,
    correctedValue: 5,
    correctionReason: 'New government school wing inaugurated.',
    updatedBy: '507f1f77bcf86cd799439012',
    updatedByNameSnapshot: 'Ramesh Gowda'
  });
  assert.equal(cor.validateSync(), undefined);
});

test('Zod validators enforce registration, login, reapply, and rejection constraints', () => {
  const badCitizen = registerCitizenSchema.safeParse({
    name: 'Ananya',
    phone: '9845011122',
    password: 'StrongPassword1',
    confirmPassword: 'MismatchPassword',
    villageCode: '614203'
  });
  assert.equal(badCitizen.success, false);

  const goodOfficer = registerOfficerSchema.safeParse({
    name: 'Ramesh Gowda',
    phone: '+91 98450 00001',
    password: 'StrongPassword1',
    confirmPassword: 'StrongPassword1',
    requestedVillageCode: '614203',
    preferredLanguage: 'kn'
  });
  assert.equal(goodOfficer.success, true);
  assert.equal(goodOfficer.data.phone, '9845000001');

  assert.equal(officerReapplySchema.safeParse({ requestedVillageCode: '614202' }).success, true);
  assert.equal(rejectOfficerSchema.safeParse({ rejectionReason: 'no' }).success, false);
  assert.equal(loginSchema.safeParse({ phone: '9845011122', password: 'secret' }).success, true);
});

test('bcrypt hashing and JWT access/refresh signing & verification work securely', async () => {
  const hash = await bcrypt.hash('CivicPass@2026', 10);
  assert.notEqual(hash, 'CivicPass@2026');
  assert.equal(await bcrypt.compare('CivicPass@2026', hash), true);
  assert.equal(await bcrypt.compare('WrongPass', hash), false);

  const fakeUser = { _id: '507f1f77bcf86cd799439011', role: ROLES.CITIZEN };
  const access = signAccessToken(fakeUser);
  const refresh = signRefreshToken(fakeUser);
  assert.equal(verifyAccessToken(access).sub, '507f1f77bcf86cd799439011');
  assert.equal(verifyRefreshToken(refresh).role, ROLES.CITIZEN);
  assert.equal(hashToken(refresh).length, 64);
});

test('RBAC & approval middleware strictly enforce role and approval boundaries', async () => {
  const adminOnly = requireRole(ROLES.SUPER_ADMIN);
  const errCitizen = await runMiddleware(adminOnly, { user: { role: ROLES.CITIZEN } });
  assert.equal(errCitizen?.statusCode, 403);
  const okAdmin = await runMiddleware(adminOnly, { user: { role: ROLES.SUPER_ADMIN } });
  assert.equal(okAdmin, null);

  const errPendingOfficer = await runMiddleware(requireApprovedOfficer, {
    user: { role: ROLES.OFFICER, accountStatus: OFFICER_ACCOUNT_STATUSES.PENDING, villageId: null }
  });
  assert.equal(errPendingOfficer?.statusCode, 403);
  assert.equal(errPendingOfficer?.code, 'OFFICER_NOT_APPROVED');

  const okApprovedOfficer = await runMiddleware(requireApprovedOfficer, {
    user: { role: ROLES.OFFICER, accountStatus: OFFICER_ACCOUNT_STATUSES.APPROVED, villageId: '614203' }
  });
  assert.equal(okApprovedOfficer, null);

  // Super Admin must NOT access village-scoped operational endpoints
  const errSuperAdminVillage = await runMiddleware(requireVillageScopedUser, {
    user: { role: ROLES.SUPER_ADMIN, villageId: null }
  });
  assert.equal(errSuperAdminVillage?.statusCode, 403);
});

test('Auth & Super Admin approval controllers enforce duplicate phone, single-officer-per-village, and rejected reapply', async () => {
  const store = [];
  let seq = 1;

  const makeDoc = (data) => {
    const doc = {
      _id: `507f1f77bcf86cd7994390${String(seq++).padStart(2, '0')}`,
      rejectionReason: '',
      reviewedBy: null,
      reviewedAt: null,
      refreshTokenHash: null,
      createdAt: new Date(),
      ...data,
      async save() {
        // Simulate partial unique index enforcement for approved officer per village
        if (this.role === ROLES.OFFICER && this.accountStatus === OFFICER_ACCOUNT_STATUSES.APPROVED && this.villageId) {
          const conflict = store.find(
            (u) =>
              u._id !== this._id &&
              u.role === ROLES.OFFICER &&
              u.accountStatus === OFFICER_ACCOUNT_STATUSES.APPROVED &&
              u.villageId === this.villageId
          );
          if (conflict) {
            const err = new Error('E11000 duplicate key error');
            err.code = 11000;
            throw err;
          }
        }
        return this;
      },
      toSafeProfile() {
        return {
          id: this._id,
          name: this.name,
          phone: this.phone,
          role: this.role,
          villageId: this.villageId || null,
          requestedVillageId: this.requestedVillageId || null,
          accountStatus: this.role === ROLES.OFFICER ? this.accountStatus : null,
          rejectionReason: this.accountStatus === OFFICER_ACCOUNT_STATUSES.REJECTED ? this.rejectionReason : undefined,
          preferredLanguage: this.preferredLanguage
        };
      }
    };
    return doc;
  };

  const origFindOne = User.findOne;
  const origCreate = User.create;

  const matchQuery = (u, q) => {
    for (const [k, v] of Object.entries(q)) {
      if (k === '_id' && typeof v === 'object' && v.$ne) {
        if (u._id === v.$ne) return false;
      } else if (u[k] !== v) {
        return false;
      }
    }
    return true;
  };

  User.findOne = (query) => {
    const found = store.find((u) => matchQuery(u, query)) || null;
    return {
      lean: async () => found,
      select: async () => found,
      then: (resolve) => resolve(found)
    };
  };
  User.create = async (data) => {
    const doc = makeDoc(data);
    store.push(doc);
    return doc;
  };

  try {
    // 1. Register citizen
    const res1 = createMockRes();
    await authController.registerCitizen(
      {
        body: {
          name: 'Ananya Rao',
          phone: '9845011122',
          password: 'StrongPassword1',
          villageCode: '614203',
          preferredLanguage: 'en'
        }
      },
      res1
    );
    assert.equal(res1.statusCode, 201);
    assert.equal(res1.body.data.user.role, ROLES.CITIZEN);
    assert.ok(res1.cookies.sv_refresh_token);

    // 2. Duplicate mobile rejected
    await assert.rejects(
      () =>
        authController.registerCitizen(
          {
            body: {
              name: 'Duplicate User',
              phone: '9845011122',
              password: 'StrongPassword1',
              villageCode: '614203',
              preferredLanguage: 'en'
            }
          },
          createMockRes()
        ),
      (err) => err.statusCode === 409 && err.code === 'PHONE_ALREADY_REGISTERED'
    );

    // 3. Register two officers for the same village
    const resOff1 = createMockRes();
    await authController.registerOfficer(
      {
        body: {
          name: 'Ramesh Gowda',
          phone: '9845000001',
          password: 'StrongPassword1',
          requestedVillageCode: '614203',
          preferredLanguage: 'kn'
        }
      },
      resOff1
    );
    assert.equal(resOff1.body.data.user.accountStatus, OFFICER_ACCOUNT_STATUSES.PENDING);
    assert.equal(resOff1.body.data.user.villageId, null);

    const resOff2 = createMockRes();
    await authController.registerOfficer(
      {
        body: {
          name: 'Deepak Kulkarni',
          phone: '9845000002',
          password: 'StrongPassword1',
          requestedVillageCode: '614203',
          preferredLanguage: 'en'
        }
      },
      resOff2
    );

    // 4. Super Admin approves officer 1
    const resApprove1 = createMockRes();
    await adminController.approveOfficerRequest(
      { params: { id: resOff1.body.data.user.id }, user: { id: 'admin-1' } },
      resApprove1
    );
    assert.equal(resApprove1.body.data.officer.accountStatus, OFFICER_ACCOUNT_STATUSES.APPROVED);
    assert.equal(resApprove1.body.data.officer.villageId, '614203');

    // 5. Super Admin CANNOT approve officer 2 for the same village
    await assert.rejects(
      () =>
        adminController.approveOfficerRequest(
          { params: { id: resOff2.body.data.user.id }, user: { id: 'admin-1' } },
          createMockRes()
        ),
      (err) => err.statusCode === 409 && err.code === 'VILLAGE_ALREADY_HAS_OFFICER'
    );

    // 6. Super Admin rejects officer 2, then officer 2 reapplies for a different village on SAME account
    const resReject = createMockRes();
    await adminController.rejectOfficerRequest(
      {
        params: { id: resOff2.body.data.user.id },
        body: { rejectionReason: 'Village already assigned to another officer.' },
        user: { id: 'admin-1' }
      },
      resReject
    );
    assert.equal(resReject.body.data.officer.accountStatus, OFFICER_ACCOUNT_STATUSES.REJECTED);

    const off2Doc = store.find((u) => u._id === resOff2.body.data.user.id);
    const resReapply = createMockRes();
    await authController.reapplyOfficer(
      { userDoc: off2Doc, body: { requestedVillageCode: '614202' } },
      resReapply
    );
    assert.equal(resReapply.body.data.user.accountStatus, OFFICER_ACCOUNT_STATUSES.PENDING);
    assert.equal(resReapply.body.data.user.requestedVillageId, '614202');
    assert.equal(store.filter((u) => u.phone === '9845000002').length, 1, 'No duplicate user account created');
  } finally {
    User.findOne = origFindOne;
    User.create = origCreate;
  }
});
