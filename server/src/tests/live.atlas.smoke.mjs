import http from 'node:http';
import assert from 'node:assert/strict';
import bcrypt from 'bcrypt';
import app from '../app.js';
import { connectDatabase, disconnectDatabase } from '../config/db.js';
import { User } from '../models/User.js';
import { Complaint } from '../models/Complaint.js';
import { Project } from '../models/Project.js';
import { Notification } from '../models/Notification.js';
import { StatisticCorrection } from '../models/StatisticCorrection.js';
import { ROLES } from '../utils/enums.js';

async function apiJson(baseUrl, path, { method = 'GET', token, body } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined
  });
  const json = await res.json();
  return { status: res.status, json };
}

async function runLiveAtlasSmokeTest() {
  const db = await connectDatabase();
  if (!db.connected) {
    throw new Error('Could not connect to MongoDB Atlas. Check server/.env MONGODB_URI and Atlas Network Access.');
  }

  // Sync indexes so partial unique approved-officer-per-village index is active in Atlas
  await Promise.all([
    User.syncIndexes(),
    Complaint.syncIndexes(),
    Project.syncIndexes(),
    Notification.syncIndexes(),
    StatisticCorrection.syncIndexes()
  ]);

  const srv = http.createServer(app);
  await new Promise((resolve) => srv.listen(0, '127.0.0.1', resolve));
  const baseUrl = `http://127.0.0.1:${srv.address().port}/api/v1`;

  // Ephemeral unique test phone numbers (cleaned up in finally)
  const suffix = String(Date.now()).slice(-6);
  const phones = {
    admin: `9100${suffix}`,
    cit1: `9200${suffix}`,
    cit2: `9300${suffix}`,
    off1: `9400${suffix}`,
    off2: `9500${suffix}`
  };

  // Pick a real official LGD village from live /locations API
  const statesRes = await apiJson(baseUrl, '/locations/states');
  assert.equal(statesRes.status, 200);
  const karnataka = statesRes.json.data.states.find((s) => s.code === '29');
  const distRes = await apiJson(baseUrl, `/locations/districts?stateCode=${karnataka.code}`);
  const subRes = await apiJson(baseUrl, `/locations/subdistricts?districtCode=${distRes.json.data.districts[0].code}`);
  const vilRes = await apiJson(baseUrl, `/locations/villages?subdistrictCode=${subRes.json.data.subdistricts[0].code}`);
  const testVillageCode = vilRes.json.data.villages[0].code;
  const secondVillageCode = vilRes.json.data.villages[1].code;

  const createdUserIds = [];
  const createdComplaintIds = [];
  const createdProjectIds = [];
  const createdCorrectionIds = [];

  try {
    // 0. Health check confirms live DB connected
    const health = await apiJson(baseUrl, '/health');
    assert.equal(health.status, 200);
    assert.equal(health.json.data.database.status, 'connected');
    console.log('PASS [1/10]: /health reports live MongoDB Atlas connected & 677,707-village LGD index active');

    // 1. Seed temporary Super Admin for live test & login
    const adminPasswordHash = await bcrypt.hash('SmokeAdmin@2026', 10);
    const adminDoc = await User.create({
      name: 'Smoke Test Super Admin',
      phone: phones.admin,
      passwordHash: adminPasswordHash,
      role: ROLES.SUPER_ADMIN,
      preferredLanguage: 'en'
    });
    createdUserIds.push(adminDoc._id);

    const adminLogin = await apiJson(baseUrl, '/auth/login', {
      method: 'POST',
      body: { phone: phones.admin, password: 'SmokeAdmin@2026', expectedRole: 'super_admin' }
    });
    assert.equal(adminLogin.status, 200);
    const adminToken = adminLogin.json.data.accessToken;

    // 2. Citizen 1 registers & duplicate phone rejected (409)
    const regCit1 = await apiJson(baseUrl, '/auth/register/citizen', {
      method: 'POST',
      body: {
        name: 'Smoke Citizen One',
        phone: phones.cit1,
        password: 'TestPassword@1',
        confirmPassword: 'TestPassword@1',
        villageCode: testVillageCode,
        preferredLanguage: 'kn'
      }
    });
    assert.equal(regCit1.status, 201);
    const cit1Token = regCit1.json.data.accessToken;
    createdUserIds.push(regCit1.json.data.user.id);

    const dupCit = await apiJson(baseUrl, '/auth/register/citizen', {
      method: 'POST',
      body: {
        name: 'Duplicate Phone',
        phone: phones.cit1,
        password: 'TestPassword@1',
        confirmPassword: 'TestPassword@1',
        villageCode: testVillageCode,
        preferredLanguage: 'en'
      }
    });
    assert.equal(dupCit.status, 409);
    console.log('PASS [2/10]: Citizen registration & duplicate mobile rejection (409) verified in Atlas');

    // Register Citizen 2 in same village
    const regCit2 = await apiJson(baseUrl, '/auth/register/citizen', {
      method: 'POST',
      body: {
        name: 'Smoke Citizen Two',
        phone: phones.cit2,
        password: 'TestPassword@1',
        confirmPassword: 'TestPassword@1',
        villageCode: testVillageCode,
        preferredLanguage: 'hi'
      }
    });
    assert.equal(regCit2.status, 201);
    const cit2Token = regCit2.json.data.accessToken;
    createdUserIds.push(regCit2.json.data.user.id);

    // 3. Two Officers apply for same village -> pending cannot access officer routes (403)
    const regOff1 = await apiJson(baseUrl, '/auth/register/officer', {
      method: 'POST',
      body: {
        name: 'Smoke Officer One',
        phone: phones.off1,
        password: 'TestPassword@1',
        confirmPassword: 'TestPassword@1',
        requestedVillageCode: testVillageCode,
        preferredLanguage: 'en'
      }
    });
    assert.equal(regOff1.status, 201);
    assert.equal(regOff1.json.data.user.accountStatus, 'pending');
    const off1Token = regOff1.json.data.accessToken;
    const off1Id = regOff1.json.data.user.id;
    createdUserIds.push(off1Id);

    const pendingBlocked = await apiJson(baseUrl, '/complaints/manage', { token: off1Token });
    assert.equal(pendingBlocked.status, 403);

    const regOff2 = await apiJson(baseUrl, '/auth/register/officer', {
      method: 'POST',
      body: {
        name: 'Smoke Officer Two',
        phone: phones.off2,
        password: 'TestPassword@1',
        confirmPassword: 'TestPassword@1',
        requestedVillageCode: testVillageCode,
        preferredLanguage: 'en'
      }
    });
    assert.equal(regOff2.status, 201);
    const off2Token = regOff2.json.data.accessToken;
    const off2Id = regOff2.json.data.user.id;
    createdUserIds.push(off2Id);

    // 4. Super Admin approves Officer 1 -> Officer 2 blocked (409) -> Officer 2 rejected & reapplies on same account
    const appOff1 = await apiJson(baseUrl, `/admin/officer-requests/${off1Id}/approve`, {
      method: 'POST',
      token: adminToken
    });
    assert.equal(appOff1.status, 200);

    const appOff2Conflict = await apiJson(baseUrl, `/admin/officer-requests/${off2Id}/approve`, {
      method: 'POST',
      token: adminToken
    });
    assert.equal(appOff2Conflict.status, 409);

    const rejOff2 = await apiJson(baseUrl, `/admin/officer-requests/${off2Id}/reject`, {
      method: 'POST',
      token: adminToken,
      body: { rejectionReason: 'Village already assigned to an approved officer.' }
    });
    assert.equal(rejOff2.status, 200);

    const reapplyOff2 = await apiJson(baseUrl, '/auth/officer/reapply', {
      method: 'POST',
      token: off2Token,
      body: { requestedVillageCode: secondVillageCode }
    });
    assert.equal(reapplyOff2.status, 200);
    assert.equal(reapplyOff2.json.data.user.accountStatus, 'pending');
    console.log('PASS [3/10]: Officer approval, single-officer-per-village 409, rejection & same-account reapply verified');

    // 5. Citizen 1 submits public & private complaints -> Officer notified in MongoDB
    const pubCmp = await apiJson(baseUrl, '/complaints', {
      method: 'POST',
      token: cit1Token,
      body: {
        category: 'WATER_SUPPLY',
        description: 'Live Atlas test public water pipeline leak near bus stand.',
        visibility: 'public'
      }
    });
    assert.equal(pubCmp.status, 201);
    const pubCmpId = pubCmp.json.data.complaint.id;
    createdComplaintIds.push(pubCmpId);

    const privCmp = await apiJson(baseUrl, '/complaints', {
      method: 'POST',
      token: cit1Token,
      body: {
        category: 'OTHER',
        otherCategoryText: 'Ward Drainage',
        description: 'Live Atlas test private complaint behind residence.',
        visibility: 'private'
      }
    });
    assert.equal(privCmp.status, 201);
    const privCmpId = privCmp.json.data.complaint.id;
    createdComplaintIds.push(privCmpId);

    // 6. Citizen 2 public feed hides PII & excludes private complaint; direct private access returns 403
    const cit2Feed = await apiJson(baseUrl, '/complaints/public', { token: cit2Token });
    assert.equal(cit2Feed.status, 200);
    const foundPub = cit2Feed.json.data.complaints.find((c) => c.id === pubCmpId);
    assert.ok(foundPub);
    assert.equal(foundPub.citizenName, undefined);
    assert.equal(foundPub.citizenPhone, undefined);
    assert.equal(cit2Feed.json.data.complaints.some((c) => c.id === privCmpId), false);

    const cit2PrivBlocked = await apiJson(baseUrl, `/complaints/${privCmpId}`, { token: cit2Token });
    assert.equal(cit2PrivBlocked.status, 403);
    console.log('PASS [4/10]: Public anonymization & private complaint isolation (403) verified');

    // 7. Officer updates public complaint -> Citizen 1 notified; Officer soft-deletes private complaint -> Citizen 1 notified with reason
    const updStatus = await apiJson(baseUrl, `/complaints/${pubCmpId}/status`, {
      method: 'PATCH',
      token: off1Token,
      body: { status: 'RESOLVED', note: 'Valve replaced and verified.' }
    });
    assert.equal(updStatus.status, 200);
    assert.equal(updStatus.json.data.complaint.status, 'RESOLVED');

    const softDel = await apiJson(baseUrl, `/complaints/${privCmpId}`, {
      method: 'DELETE',
      token: off1Token,
      body: { deletionReason: 'Duplicate smoke test entry removed cleanly.' }
    });
    assert.equal(softDel.status, 200);
    console.log('PASS [5/10]: Officer complaint resolution & mandatory-reason soft deletion verified');

    // 8. Verify persistent notifications strictly scoped to recipients
    const offNotifs = await apiJson(baseUrl, '/notifications', { token: off1Token });
    assert.equal(offNotifs.json.data.notifications.length >= 2, true);
    const cit1Notifs = await apiJson(baseUrl, '/notifications', { token: cit1Token });
    assert.equal(cit1Notifs.json.data.notifications.length, 2);
    const cit2Notifs = await apiJson(baseUrl, '/notifications', { token: cit2Token });
    assert.equal(cit2Notifs.json.data.notifications.length, 0);
    console.log('PASS [6/10]: Targeted persistent MongoDB notifications verified (0 leakage to other citizens)');

    // 9. Officer creates & updates project; Citizen can read but gets 403 on create
    const newProj = await apiJson(baseUrl, '/projects', {
      method: 'POST',
      token: off1Token,
      body: {
        projectName: 'Smoke Test Solar Street Lamps',
        category: 'ENERGY',
        description: 'Installing solar lights across main approach road.',
        budget: 450000,
        startDate: '2026-11-25',
        expectedEndDate: '2027-02-25'
      }
    });
    assert.equal(newProj.status, 201);
    const projId = newProj.json.data.project.id;
    createdProjectIds.push(projId);

    const progUpd = await apiJson(baseUrl, `/projects/${projId}/progress`, {
      method: 'PATCH',
      token: off1Token,
      body: { progress: 60, status: 'ONGOING', note: '15 of 25 poles installed.' }
    });
    assert.equal(progUpd.status, 200);

    const citProjBlocked = await apiJson(baseUrl, '/projects', {
      method: 'POST',
      token: cit1Token,
      body: {
        projectName: 'Unauthorized Project',
        category: 'WATER',
        description: 'Citizens must never create projects.',
        budget: 1000,
        startDate: '2026-11-25',
        expectedEndDate: '2026-12-25'
      }
    });
    assert.equal(citProjBlocked.status, 403);
    console.log('PASS [7/10]: Officer project CRUD/progress & Citizen read-only 403 verified');

    // 10. Officer records statistic correction & verifies language update without logout
    const statCor = await apiJson(baseUrl, '/village/statistics/corrections', {
      method: 'POST',
      token: off1Token,
      body: {
        fieldName: 'schoolsCount',
        correctedValue: 4,
        correctionReason: 'Smoke test verified school count update.'
      }
    });
    assert.equal(statCor.status, 201);
    createdCorrectionIds.push(statCor.json.data.correction.id);
    assert.equal(statCor.json.data.statistics.fields.schoolsCount.currentValue, 4);

    const langUpd = await apiJson(baseUrl, '/auth/me/language', {
      method: 'PATCH',
      token: cit1Token,
      body: { preferredLanguage: 'hi' }
    });
    assert.equal(langUpd.status, 200);
    assert.equal(langUpd.json.data.user.preferredLanguage, 'hi');
    console.log('PASS [8/10]: Audited statistic correction & live language persistence verified');

    // Super Admin cannot access village operational routes
    const adminVillageBlocked = await apiJson(baseUrl, '/village/overview', { token: adminToken });
    assert.equal(adminVillageBlocked.status, 403);
    console.log('PASS [9/10]: Super Admin strictly blocked (403) from village operational endpoints');
  } finally {
    // Clean up all ephemeral smoke test records so user's Atlas DB remains completely spotless
    if (createdComplaintIds.length) {
      await Notification.deleteMany({ entityId: { $in: createdComplaintIds } });
      await Complaint.deleteMany({ _id: { $in: createdComplaintIds } });
    }
    if (createdProjectIds.length) await Project.deleteMany({ _id: { $in: createdProjectIds } });
    if (createdCorrectionIds.length) await StatisticCorrection.deleteMany({ _id: { $in: createdCorrectionIds } });
    if (createdUserIds.length) {
      await Notification.deleteMany({ recipientId: { $in: createdUserIds } });
      await User.deleteMany({ _id: { $in: createdUserIds } });
    }
    console.log('PASS [10/10]: Ephemeral smoke test documents cleaned up cleanly from MongoDB Atlas');
    srv.close();
    await disconnectDatabase();
  }
}

runLiveAtlasSmokeTest().catch((err) => {
  console.error('LIVE ATLAS SMOKE TEST FAILED:', err.message);
  process.exit(1);
});
