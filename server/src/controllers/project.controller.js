import { Project } from '../models/Project.js';
import { AppError } from '../utils/AppError.js';
import { sendSuccess } from '../utils/apiResponse.js';

function serializeProject(doc) {
  return {
    id: String(doc._id),
    villageId: doc.villageId,
    officerId: String(doc.officerId),
    officerName: doc.officerName,
    projectName: doc.projectName,
    category: doc.category,
    description: doc.description,
    budget: doc.budget,
    startDate: doc.startDate,
    expectedEndDate: doc.expectedEndDate,
    progress: doc.progress,
    status: doc.status,
    progressHistory: (doc.progressHistory || []).map((entry) => ({
      progress: entry.progress,
      status: entry.status,
      note: entry.note,
      updatedByName: entry.updatedByNameSnapshot,
      updatedAt: entry.updatedAt
    })),
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt
  };
}

function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export async function listProjects(req, res) {
  // Always derive villageId from authenticated user
  const villageId = req.user.villageId;
  const { status, category, q, page, limit } = req.query;

  const filter = { villageId };
  if (status) filter.status = status;
  if (category) filter.category = category;
  if (q) {
    const regex = new RegExp(escapeRegex(q), 'i');
    filter.$or = [{ projectName: regex }, { description: regex }];
  }

  const skip = (page - 1) * limit;

  const [items, total] = await Promise.all([
    Project.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    Project.countDocuments(filter)
  ]);

  return sendSuccess(res, {
    data: { projects: items.map(serializeProject) },
    meta: { page, limit, total, totalPages: Math.ceil(total / limit) || 1 }
  });
}

export async function getProjectById(req, res) {
  const villageId = req.user.villageId;
  const project = await Project.findOne({ _id: req.params.id, villageId }).lean();

  if (!project) {
    throw new AppError(404, 'PROJECT_NOT_FOUND', 'Development project not found for your village.');
  }

  return sendSuccess(res, {
    data: { project: serializeProject(project) }
  });
}

export async function createProject(req, res) {
  const { projectName, category, description, budget, startDate, expectedEndDate } = req.body;

  const project = await Project.create({
    villageId: req.user.villageId,
    officerId: req.user.id,
    officerName: req.user.name,
    projectName,
    category,
    description,
    budget,
    startDate: new Date(startDate),
    expectedEndDate: new Date(expectedEndDate),
    progress: 0,
    status: 'PLANNED',
    progressHistory: [
      {
        progress: 0,
        status: 'PLANNED',
        note: 'Project created and registered in village development plan.',
        updatedBy: req.user.id,
        updatedByNameSnapshot: req.user.name,
        updatedAt: new Date()
      }
    ]
  });

  return sendSuccess(res, {
    statusCode: 201,
    message: 'Development project created successfully.',
    data: { project: serializeProject(project) }
  });
}

export async function updateProject(req, res) {
  const project = await Project.findOne({ _id: req.params.id, villageId: req.user.villageId });
  if (!project) {
    throw new AppError(404, 'PROJECT_NOT_FOUND', 'Development project not found for your village.');
  }

  const nextStartDate = req.body.startDate ? new Date(req.body.startDate) : project.startDate;
  const nextExpectedEndDate = req.body.expectedEndDate
    ? new Date(req.body.expectedEndDate)
    : project.expectedEndDate;

  if (nextExpectedEndDate < nextStartDate) {
    throw new AppError(400, 'INVALID_DATES', 'Expected end date cannot be earlier than start date.');
  }

  if (req.body.projectName !== undefined) project.projectName = req.body.projectName;
  if (req.body.category !== undefined) project.category = req.body.category;
  if (req.body.description !== undefined) project.description = req.body.description;
  if (req.body.budget !== undefined) project.budget = req.body.budget;
  project.startDate = nextStartDate;
  project.expectedEndDate = nextExpectedEndDate;

  await project.save();

  return sendSuccess(res, {
    message: 'Project details updated successfully.',
    data: { project: serializeProject(project) }
  });
}

export async function updateProjectProgress(req, res) {
  const project = await Project.findOne({ _id: req.params.id, villageId: req.user.villageId });
  if (!project) {
    throw new AppError(404, 'PROJECT_NOT_FOUND', 'Development project not found for your village.');
  }

  const { progress, status, note } = req.body;

  project.progress = progress;
  project.status = status;
  project.progressHistory.push({
    progress,
    status,
    note,
    updatedBy: req.user.id,
    updatedByNameSnapshot: req.user.name,
    updatedAt: new Date()
  });

  await project.save();

  return sendSuccess(res, {
    message: 'Project progress recorded successfully.',
    data: { project: serializeProject(project) }
  });
}
