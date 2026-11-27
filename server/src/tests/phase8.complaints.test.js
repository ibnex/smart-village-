import test from 'node:test';
import assert from 'node:assert/strict';
import { Complaint } from '../models/Complaint.js';
import { User } from '../models/User.js';
import { matchesImageMagicBytes } from '../middleware/upload.js';
import {
  createComplaintSchema,
  softDeleteComplaintSchema
} from '../validators/complaint.validator.js';
import * as complaintController from '../controllers/complaint.controller.js';
import { ROLES, OFFICER_ACCOUNT_STATUSES } from '../utils/enums.js';

function createMockRes() {
  return {
    statusCode: 200,
    body: null,
    status(c) {
      this.statusCode = c;
      return this;
    },
    json(p) {
      this.body = p;
      return this;
    }
  };
}

test('Image upload magic-byte verification accepts real headers and rejects spoofed files', () => {
  const validJpeg = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01]);
  const validPng = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d]);
  const validWebp = Buffer.from('RIFF\x24\x00\x00\x00WEBP', 'binary');
  const spoofedHtml = Buffer.from('<html><script>alert(1)</script></html>', 'utf8');

  assert.equal(matchesImageMagicBytes(validJpeg, 'image/jpeg'), true);
  assert.equal(matchesImageMagicBytes(validPng, 'image/png'), true);
  assert.equal(matchesImageMagicBytes(validWebp, 'image/webp'), true);
  assert.equal(matchesImageMagicBytes(spoofedHtml, 'image/jpeg'), false);
});

test('Complaint validators enforce OTHER text, required location fields, and mandatory deletion reason', () => {
  const badOther = createComplaintSchema.safeParse({
    category: 'OTHER',
    otherCategoryText: '',
    description: 'Some valid description over ten characters.',
    areaLocality: 'Gandhi Nagar, 2nd Cross',
    nearbyLandmark: 'Near Government School',
    visibility: 'public'
  });
  assert.equal(badOther.success, false);

  const missingLocation = createComplaintSchema.safeParse({
    category: 'WATER_SUPPLY',
    description: 'Pipeline burst near the main cross road.',
    visibility: 'public'
  });
  assert.equal(missingLocation.success, false);

  const goodOther = createComplaintSchema.safeParse({
    category: 'OTHER',
    otherCategoryText: 'Community Hall Roof',
    description: 'Roof leaks heavily during rain inside community hall.',
    areaLocality: 'Gandhi Nagar, 2nd Cross',
    nearbyLandmark: 'Near Government School',
    additionalDirections: 'Behind the school, beside the water tank',
    visibility: 'private'
  });
  assert.equal(goodOther.success, true);
  assert.equal(goodOther.data.areaLocality, 'Gandhi Nagar, 2nd Cross');
  assert.equal(goodOther.data.nearbyLandmark, 'Near Government School');
  assert.equal(goodOther.data.additionalDirections, 'Behind the school, beside the water tank');

  const withoutOptionalDirections = createComplaintSchema.safeParse({
    category: 'WATER_SUPPLY',
    description: 'Water supply valve broken since yesterday.',
    areaLocality: 'Ward 2 Main Road',
    nearbyLandmark: 'Opposite Gram Panchayat Office',
    visibility: 'public'
  });
  assert.equal(withoutOptionalDirections.success, true);
  assert.equal(withoutOptionalDirections.data.additionalDirections, '');

  assert.equal(softDeleteComplaintSchema.safeParse({ deletionReason: 'bad' }).success, false);
  assert.equal(
    softDeleteComplaintSchema.safeParse({ deletionReason: 'Duplicate submission of existing ticket.' }).success,
    true
  );
});

test('Complaint lifecycle enforces public anonymization, private isolation, direct Resolved, and soft-delete', async () => {
  const store = [];
  const events = [];
  let seq = 1;

  const origCreate = Complaint.create;
  const origFind = Complaint.find;
  const origFindOne = Complaint.findOne;
  const origCount = Complaint.countDocuments;
  const origUserFindOne = User.findOne;

  const matchFilter = (doc, filter) => {
    for (const [k, v] of Object.entries(filter)) {
      if (doc[k] !== v) return false;
    }
    return true;
  };

  Complaint.create = async (data) => {
    const doc = {
      _id: `507f1f77bcf86cd7994392${String(seq++).padStart(2, '0')}`,
      isDeleted: false,
      createdAt: new Date(),
      updatedAt: new Date(),
      ...data,
      async save() {
        this.updatedAt = new Date();
        return this;
      }
    };
    store.push(doc);
    return doc;
  };

  Complaint.find = (filter) => {
    const rows = store.filter((c) => matchFilter(c, filter));
    return {
      sort: () => ({
        skip: () => ({
          limit: () => ({
            lean: async () => rows
          })
        })
      })
    };
  };

  Complaint.countDocuments = async (filter) => store.filter((c) => matchFilter(c, filter)).length;

  Complaint.findOne = (filter) => {
    const found = store.find((c) => matchFilter(c, filter)) || null;
    return {
      lean: async () => found,
      then: (resolve) => resolve(found)
    };
  };

  User.findOne = () => ({
    select: () => ({
      lean: async () => ({ _id: 'off-1' })
    })
  });

  complaintController.registerComplaintNotificationDispatcher({
    onComplaintCreated: async (p) => events.push({ type: 'CREATED', officerId: p.officerId }),
    onComplaintStatusUpdated: async (p) => events.push({ type: 'STATUS', citizenId: p.complaint.citizenId, status: p.status }),
    onComplaintDeleted: async (p) => events.push({ type: 'DELETED', citizenId: p.complaint.citizenId, reason: p.deletionReason })
  });

  try {
    const citizen1 = { id: 'cit-1', name: 'Ananya Rao', phone: '9845011122', role: ROLES.CITIZEN, villageId: '614203' };
    const citizen2 = { id: 'cit-2', name: 'Mahesh Kumar', phone: '9845099887', role: ROLES.CITIZEN, villageId: '614203' };
    const outsider = { id: 'cit-3', name: 'Other Village', phone: '9845088776', role: ROLES.CITIZEN, villageId: '614202' };
    const officer = {
      id: 'off-1',
      name: 'Ramesh Gowda',
      phone: '9845000001',
      role: ROLES.OFFICER,
      accountStatus: OFFICER_ACCOUNT_STATUSES.APPROVED,
      villageId: '614203'
    };

    // 1. Citizen 1 submits PUBLIC and PRIVATE complaints
    const pubRes = createMockRes();
    await complaintController.createComplaint(
      {
        user: citizen1,
        body: {
          category: 'WATER_SUPPLY',
          otherCategoryText: '',
          description: 'Overhead tank pipe leaking near east lane.',
          areaLocality: 'Gandhi Nagar, 2nd Cross',
          nearbyLandmark: 'Near Government School',
          additionalDirections: 'Behind the school, beside the water tank',
          visibility: 'public'
        }
      },
      pubRes
    );
    assert.equal(pubRes.statusCode, 201);
    assert.equal(pubRes.body.data.complaint.areaLocality, 'Gandhi Nagar, 2nd Cross');
    assert.equal(pubRes.body.data.complaint.nearbyLandmark, 'Near Government School');
    assert.equal(pubRes.body.data.complaint.additionalDirections, 'Behind the school, beside the water tank');
    const pubId = pubRes.body.data.complaint.id;

    const privRes = createMockRes();
    await complaintController.createComplaint(
      {
        user: citizen1,
        body: {
          category: 'PUBLIC_SAFETY',
          otherCategoryText: '',
          description: 'Confidential street encroachment report behind plot 14.',
          areaLocality: 'East Extension',
          nearbyLandmark: 'Near Temple Road',
          additionalDirections: '',
          visibility: 'private'
        }
      },
      privRes
    );
    const privId = privRes.body.data.complaint.id;

    // 2. Citizen 2 fetches All Village Public Complaints -> NEVER sees private complaint or Citizen 1 identity
    const feedRes = createMockRes();
    await complaintController.listPublicVillageComplaints(
      { user: citizen2, query: { page: 1, limit: 20 } },
      feedRes
    );
    assert.equal(feedRes.body.data.complaints.length, 1);
    const pubItem = feedRes.body.data.complaints[0];
    assert.equal(pubItem.id, pubId);
    assert.equal(pubItem.citizenName, undefined, 'Public feed must NEVER expose complainant name');
    assert.equal(pubItem.citizenPhone, undefined, 'Public feed must NEVER expose complainant phone');
    assert.equal(pubItem.citizenId, undefined, 'Public feed must NEVER expose complainant ID');
    assert.equal(pubItem.statusHistory[0].updatedByName, 'Citizen');

    // 3. Citizen 2 CANNOT open Citizen 1's private complaint (403)
    await assert.rejects(
      () => complaintController.getComplaintById({ user: citizen2, params: { id: privId } }, createMockRes()),
      (err) => err.statusCode === 403 && err.code === 'PRIVATE_COMPLAINT_FORBIDDEN'
    );

    // 4. Outsider from another village CANNOT open even public complaint (404)
    await assert.rejects(
      () => complaintController.getComplaintById({ user: outsider, params: { id: pubId } }, createMockRes()),
      (err) => err.statusCode === 404 && err.code === 'COMPLAINT_NOT_FOUND'
    );

    // 5. Citizen 1 sees own private complaint under /mine?visibility=private
    const minePriv = createMockRes();
    await complaintController.listMyComplaints(
      { user: citizen1, query: { visibility: 'private', page: 1, limit: 20 } },
      minePriv
    );
    assert.equal(minePriv.body.data.complaints.length, 1);
    assert.equal(minePriv.body.data.complaints[0].id, privId);

    // 6. Officer sees BOTH public & private with citizen identity and can move directly to RESOLVED
    const offList = createMockRes();
    await complaintController.listOfficerComplaints(
      { user: officer, query: { visibility: 'all', page: 1, limit: 20 } },
      offList
    );
    assert.equal(offList.body.data.complaints.length, 2);
    assert.equal(offList.body.data.complaints[0].citizenName, 'Ananya Rao');
    assert.equal(offList.body.data.complaints[0].citizenPhone, '9845011122');

    const resolveRes = createMockRes();
    await complaintController.updateComplaintStatus(
      {
        user: officer,
        params: { id: pubId },
        body: { status: 'RESOLVED', note: 'Valve replaced and verified with ward residents.' }
      },
      resolveRes
    );
    assert.equal(resolveRes.body.data.complaint.status, 'RESOLVED');
    assert.equal(resolveRes.body.data.complaint.statusHistory.length, 2);

    // 7. Officer soft-deletes private complaint with mandatory reason -> hidden immediately & audit preserved
    const delRes = createMockRes();
    await complaintController.softDeleteComplaint(
      {
        user: officer,
        params: { id: privId },
        body: { deletionReason: 'Verified duplicate of resolved civil record.' }
      },
      delRes
    );
    assert.equal(delRes.body.data.isDeleted, true);
    const rawDeleted = store.find((c) => c._id === privId);
    assert.equal(rawDeleted.isDeleted, true);
    assert.equal(rawDeleted.deletionReason, 'Verified duplicate of resolved civil record.');

    const offListAfter = createMockRes();
    await complaintController.listOfficerComplaints(
      { user: officer, query: { visibility: 'all', page: 1, limit: 20 } },
      offListAfter
    );
    assert.equal(offListAfter.body.data.complaints.length, 1);

    // Verify notification hook dispatch sequence
    assert.equal(events.filter((e) => e.type === 'CREATED').length, 2);
    assert.equal(events.filter((e) => e.type === 'STATUS' && e.status === 'RESOLVED').length, 1);
    assert.equal(events.filter((e) => e.type === 'DELETED').length, 1);
  } finally {
    Complaint.create = origCreate;
    Complaint.find = origFind;
    Complaint.findOne = origFindOne;
    Complaint.countDocuments = origCount;
    User.findOne = origUserFindOne;
    complaintController.registerComplaintNotificationDispatcher(null);
  }
});
