import test from 'node:test';
import assert from 'node:assert/strict';
import { Project } from '../models/Project.js';
import * as projectController from '../controllers/project.controller.js';
import {
  createProjectSchema,
  updateProjectProgressSchema
} from '../validators/project.validator.js';
import { requireApprovedOfficer, requireVillageScopedUser } from '../middleware/auth.js';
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

function runMw(mw, req) {
  return new Promise((resolve) => mw(req, {}, (err) => resolve(err || null)));
}

test('Project Zod validators enforce valid dates and 0-100 integer progress', () => {
  const badDates = createProjectSchema.safeParse({
    projectName: 'Village Road',
    category: 'INFRASTRUCTURE',
    description: 'Concrete road from main gate to primary school.',
    budget: 1000000,
    startDate: '2026-10-10',
    expectedEndDate: '2026-09-01'
  });
  assert.equal(badDates.success, false);

  const badProgress = updateProjectProgressSchema.safeParse({
    progress: 120,
    status: 'ONGOING',
    note: 'Invalid progress above 100'
  });
  assert.equal(badProgress.success, false);

  const validProgress = updateProjectProgressSchema.safeParse({
    progress: 75,
    status: 'ONGOING',
    note: 'Pipeline laying completed across Ward 2.'
  });
  assert.equal(validProgress.success, true);
});

test('Citizens and Super Admin cannot invoke officer project mutation middleware', async () => {
  const citizenErr = await runMw(requireApprovedOfficer, {
    user: { id: 'cit-1', role: ROLES.CITIZEN, villageId: '614203' }
  });
  assert.equal(citizenErr?.statusCode, 403);

  const adminReadErr = await runMw(requireVillageScopedUser, {
    user: { id: 'adm-1', role: ROLES.SUPER_ADMIN, villageId: null }
  });
  assert.equal(adminReadErr?.statusCode, 403);

  const citizenReadOk = await runMw(requireVillageScopedUser, {
    user: { id: 'cit-1', role: ROLES.CITIZEN, villageId: '614203' }
  });
  assert.equal(citizenReadOk, null);
});

test('Officer creates, edits, updates progress history, and cross-village access is blocked', async () => {
  const store = [];
  let seq = 1;

  const origCreate = Project.create;
  const origFindOne = Project.findOne;
  const origFind = Project.find;
  const origCount = Project.countDocuments;

  Project.create = async (data) => {
    const doc = {
      _id: `507f1f77bcf86cd7994391${String(seq++).padStart(2, '0')}`,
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

  Project.findOne = (query) => {
    const found = store.find((p) => p._id === query._id && p.villageId === query.villageId) || null;
    return {
      lean: async () => found,
      then: (resolve) => resolve(found)
    };
  };

  Project.find = (filter) => {
    const rows = store.filter((p) => {
      if (p.villageId !== filter.villageId) return false;
      if (filter.status && p.status !== filter.status) return false;
      return true;
    });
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

  Project.countDocuments = async (filter) =>
    store.filter((p) => p.villageId === filter.villageId && (!filter.status || p.status === filter.status)).length;

  try {
    const officerA = {
      id: 'off-a',
      name: 'Ramesh Gowda',
      role: ROLES.OFFICER,
      accountStatus: OFFICER_ACCOUNT_STATUSES.APPROVED,
      villageId: '614203'
    };
    const officerB = {
      id: 'off-b',
      name: 'Other Village Officer',
      role: ROLES.OFFICER,
      accountStatus: OFFICER_ACCOUNT_STATUSES.APPROVED,
      villageId: '614202'
    };
    const citizenA = { id: 'cit-a', role: ROLES.CITIZEN, villageId: '614203' };
    const citizenB = { id: 'cit-b', role: ROLES.CITIZEN, villageId: '614202' };

    // 1. Create project
    const createRes = createMockRes();
    await projectController.createProject(
      {
        user: officerA,
        body: {
          projectName: 'Jal Jeevan Tap Extension',
          category: 'WATER',
          description: 'Metered tap connections for 120 homes in West Ward.',
          budget: 1800000,
          startDate: '2026-11-01',
          expectedEndDate: '2027-03-01'
        }
      },
      createRes
    );
    assert.equal(createRes.statusCode, 201);
    const createdId = createRes.body.data.project.id;
    assert.equal(createRes.body.data.project.progress, 0);
    assert.equal(createRes.body.data.project.status, 'PLANNED');
    assert.equal(createRes.body.data.project.progressHistory.length, 1);

    // 2. Officer edits details
    const editRes = createMockRes();
    await projectController.updateProject(
      { user: officerA, params: { id: createdId }, body: { budget: 1950000 } },
      editRes
    );
    assert.equal(editRes.body.data.project.budget, 1950000);

    // 3. Officer records progress update
    const progRes = createMockRes();
    await projectController.updateProjectProgress(
      {
        user: officerA,
        params: { id: createdId },
        body: { progress: 45, status: 'ONGOING', note: 'Main distribution pipes laid and tested.' }
      },
      progRes
    );
    assert.equal(progRes.body.data.project.progress, 45);
    assert.equal(progRes.body.data.project.status, 'ONGOING');
    assert.equal(progRes.body.data.project.progressHistory.length, 2);

    // 4. Same-village citizen can read project
    const citizenView = createMockRes();
    await projectController.getProjectById({ user: citizenA, params: { id: createdId } }, citizenView);
    assert.equal(citizenView.body.data.project.id, createdId);

    // 5. Other-village citizen & other-village officer are strictly blocked (404)
    await assert.rejects(
      () => projectController.getProjectById({ user: citizenB, params: { id: createdId } }, createMockRes()),
      (err) => err.statusCode === 404 && err.code === 'PROJECT_NOT_FOUND'
    );
    await assert.rejects(
      () =>
        projectController.updateProjectProgress(
          {
            user: officerB,
            params: { id: createdId },
            body: { progress: 100, status: 'COMPLETED', note: 'Unauthorized cross-village attempt.' }
          },
          createMockRes()
        ),
      (err) => err.statusCode === 404 && err.code === 'PROJECT_NOT_FOUND'
    );
  } finally {
    Project.create = origCreate;
    Project.findOne = origFindOne;
    Project.find = origFind;
    Project.countDocuments = origCount;
  }
});
