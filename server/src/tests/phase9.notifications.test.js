import test from 'node:test';
import assert from 'node:assert/strict';
import { Notification } from '../models/Notification.js';
import { User } from '../models/User.js';
import { signAccessToken } from '../utils/tokens.js';
import { authenticateSocket } from '../sockets/socketAuth.js';
import { initializeNotificationSocket } from '../sockets/notificationSocket.js';
import { complaintNotificationDispatcher } from '../services/notification.service.js';
import * as notificationController from '../controllers/notification.controller.js';
import { ROLES } from '../utils/enums.js';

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

test('Socket.IO auth middleware rejects unauthenticated/invalid tokens and joins valid users only to their own room', async () => {
  const origFindById = User.findById;
  User.findById = async (id) =>
    id === 'cit-1'
      ? {
          _id: 'cit-1',
          toSafeProfile: () => ({ id: 'cit-1', name: 'Ananya', role: ROLES.CITIZEN, villageId: '614203' })
        }
      : null;

  try {
    // 1. Missing token rejected
    const missingErr = await new Promise((resolve) =>
      authenticateSocket({ handshake: { auth: {}, headers: {} } }, resolve)
    );
    assert.equal(missingErr?.message, 'UNAUTHORIZED');

    // 2. Invalid token rejected
    const badErr = await new Promise((resolve) =>
      authenticateSocket({ handshake: { auth: { token: 'invalid.jwt.token' }, headers: {} } }, resolve)
    );
    assert.equal(badErr?.message, 'INVALID_TOKEN');

    // 3. Valid token accepted & joined strictly to user:cit-1
    const token = signAccessToken({ _id: 'cit-1', role: ROLES.CITIZEN });
    const joinedRooms = [];
    const mockSocket = {
      handshake: { auth: { token }, headers: {} },
      join(room) {
        joinedRooms.push(room);
      }
    };

    const okErr = await new Promise((resolve) => authenticateSocket(mockSocket, resolve));
    assert.equal(okErr, undefined);
    assert.equal(mockSocket.user.id, 'cit-1');

    let connectionHandler = null;
    initializeNotificationSocket({
      use() {},
      on(event, fn) {
        if (event === 'connection') connectionHandler = fn;
      }
    });
    connectionHandler(mockSocket);
    assert.deepEqual(joinedRooms, ['user:cit-1']);
  } finally {
    User.findById = origFindById;
  }
});

test('Notification routing strictly delivers to the single authorized recipient and persists across read/unread actions', async () => {
  const store = [];
  const emitted = [];
  let seq = 1;

  const origCreate = Notification.create;
  const origCount = Notification.countDocuments;
  const origFind = Notification.find;
  const origFindOneAndUpdate = Notification.findOneAndUpdate;
  const origUpdateMany = Notification.updateMany;

  Notification.create = async (data) => {
    const doc = {
      _id: `507f1f77bcf86cd7994393${String(seq++).padStart(2, '0')}`,
      createdAt: new Date(),
      ...data
    };
    store.push(doc);
    return doc;
  };

  Notification.countDocuments = async (filter) =>
    store.filter(
      (n) =>
        String(n.recipientId) === String(filter.recipientId) &&
        (filter.isRead === undefined || n.isRead === filter.isRead)
    ).length;

  Notification.find = (filter) => {
    const rows = store.filter(
      (n) =>
        String(n.recipientId) === String(filter.recipientId) &&
        (filter.isRead === undefined || n.isRead === filter.isRead)
    );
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

  Notification.findOneAndUpdate = async (filter, update) => {
    const found = store.find(
      (n) => n._id === filter._id && String(n.recipientId) === String(filter.recipientId)
    );
    if (!found) return null;
    Object.assign(found, update.$set);
    return found;
  };

  Notification.updateMany = async (filter, update) => {
    let modifiedCount = 0;
    for (const n of store) {
      if (String(n.recipientId) === String(filter.recipientId) && n.isRead === false) {
        Object.assign(n, update.$set);
        modifiedCount++;
      }
    }
    return { modifiedCount };
  };

  const mockIo = {
    to(room) {
      return {
        emit(event, payload) {
          emitted.push({ room, event, payload });
        }
      };
    }
  };

  try {
    const sampleComplaint = {
      _id: '507f1f77bcf86cd799439901',
      complaintNumber: 'CMP-2026-000901',
      villageId: '614203',
      citizenId: 'cit-owner',
      category: 'WATER_SUPPLY',
      otherCategoryText: '',
      visibility: 'public'
    };

    // 1. New complaint notifies ONLY assigned Village Officer
    await complaintNotificationDispatcher.onComplaintCreated({
      io: mockIo,
      officerId: 'off-1',
      complaint: sampleComplaint
    });
    assert.equal(emitted.some((e) => e.room === 'user:off-1' && e.event === 'notification:new'), true);
    assert.equal(emitted.some((e) => e.room === 'user:cit-owner'), false);

    // 2. Status update on PUBLIC complaint notifies ONLY submitting citizen (cit-owner)
    await complaintNotificationDispatcher.onComplaintStatusUpdated({
      io: mockIo,
      complaint: sampleComplaint,
      status: 'IN_PROGRESS',
      note: 'Pipeline replacement started.'
    });
    assert.equal(
      emitted.some(
        (e) =>
          e.room === 'user:cit-owner' &&
          e.event === 'notification:new' &&
          e.payload.type === 'COMPLAINT_STATUS_UPDATED'
      ),
      true
    );

    // 3. Soft deletion notifies ONLY submitting citizen WITH mandatory deletionReason
    await complaintNotificationDispatcher.onComplaintDeleted({
      io: mockIo,
      complaint: sampleComplaint,
      deletionReason: 'Duplicate report of CMP-2026-000800.'
    });
    const deleteEvent = emitted.find(
      (e) => e.room === 'user:cit-owner' && e.event === 'notification:new' && e.payload.type === 'COMPLAINT_DELETED'
    );
    assert.ok(deleteEvent);
    assert.equal(deleteEvent.payload.metadata.deletionReason, 'Duplicate report of CMP-2026-000800.');

    // 4. Another citizen (cit-other) sees ZERO notifications and CANNOT mark cit-owner's notification read
    const otherList = createMockRes();
    await notificationController.listNotifications(
      { user: { id: 'cit-other' }, query: { unreadOnly: false, page: 1, limit: 30 } },
      otherList
    );
    assert.equal(otherList.body.data.notifications.length, 0);

    const ownerNotifId = store.find((n) => n.recipientId === 'cit-owner')._id;
    await assert.rejects(
      () =>
        notificationController.markNotificationRead(
          { user: { id: 'cit-other' }, params: { id: ownerNotifId } },
          createMockRes()
        ),
      (err) => err.statusCode === 404 && err.code === 'NOTIFICATION_NOT_FOUND'
    );

    // 5. Owner marks one read, checks unread count = 1, then marks all read
    const markRes = createMockRes();
    await notificationController.markNotificationRead(
      { user: { id: 'cit-owner' }, params: { id: ownerNotifId } },
      markRes
    );
    assert.equal(markRes.body.data.notification.isRead, true);

    const unreadRes = createMockRes();
    await notificationController.getUnreadCount({ user: { id: 'cit-owner' } }, unreadRes);
    assert.equal(unreadRes.body.data.unreadCount, 1);

    const readAllRes = createMockRes();
    await notificationController.markAllNotificationsRead({ user: { id: 'cit-owner' } }, readAllRes);
    assert.equal(readAllRes.body.data.updatedCount, 1);
  } finally {
    Notification.create = origCreate;
    Notification.countDocuments = origCount;
    Notification.find = origFind;
    Notification.findOneAndUpdate = origFindOneAndUpdate;
    Notification.updateMany = origUpdateMany;
  }
});
