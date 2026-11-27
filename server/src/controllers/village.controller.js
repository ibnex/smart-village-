import { User } from '../models/User.js';
import { Complaint } from '../models/Complaint.js';
import { Project } from '../models/Project.js';
import { locationDirectoryService } from '../services/locationDirectory.service.js';
import { villageStatsService } from '../services/villageStats.service.js';
import { AppError } from '../utils/AppError.js';
import { OFFICER_ACCOUNT_STATUSES, ROLES } from '../utils/enums.js';
import { sendSuccess } from '../utils/apiResponse.js';

export async function getVillageOverview(req, res) {
  // Always derive villageId from authenticated user — never from client params/body
  const villageId = req.user.villageId;
  const village = await locationDirectoryService.getVillageByCode(villageId);
  if (!village) {
    throw new AppError(404, 'VILLAGE_NOT_FOUND', 'Registered village record could not be found in LGD directory.');
  }

  const [statistics, assignedOfficer, projectCounts, publicComplaintCount, openComplaintCount] = await Promise.all([
    villageStatsService.getEffectiveStatistics(villageId),
    User.findOne({
      role: ROLES.OFFICER,
      accountStatus: OFFICER_ACCOUNT_STATUSES.APPROVED,
      villageId
    })
      .select('name')
      .lean(),
    Project.aggregate([
      { $match: { villageId } },
      { $group: { _id: '$status', count: { $sum: 1 } } }
    ]),
    Complaint.countDocuments({ villageId, isDeleted: false, visibility: 'public' }),
    Complaint.countDocuments(
      req.user.role === ROLES.OFFICER
        ? { villageId, isDeleted: false, status: { $ne: 'RESOLVED' } }
        : { villageId, isDeleted: false, visibility: 'public', status: { $ne: 'RESOLVED' } }
    )
  ]);

  const projectsByStatus = Object.fromEntries(projectCounts.map((item) => [item._id, item.count]));
  const totalProjects = projectCounts.reduce((acc, item) => acc + item.count, 0);

  return sendSuccess(res, {
    data: {
      village,
      assignedOfficer: assignedOfficer ? { name: assignedOfficer.name } : null,
      statistics,
      summary: {
        totalProjects,
        ongoingProjects: projectsByStatus.ONGOING || 0,
        completedProjects: projectsByStatus.COMPLETED || 0,
        publicComplaints: publicComplaintCount,
        openComplaints: openComplaintCount
      }
    }
  });
}

export async function getVillageStatistics(req, res) {
  const villageId = req.user.villageId;
  const [village, statistics] = await Promise.all([
    locationDirectoryService.getVillageByCode(villageId),
    villageStatsService.getEffectiveStatistics(villageId)
  ]);

  if (!village) {
    throw new AppError(404, 'VILLAGE_NOT_FOUND', 'Registered village record could not be found in LGD directory.');
  }

  return sendSuccess(res, {
    data: {
      village,
      statistics
    }
  });
}

export async function getCorrectionHistory(req, res) {
  const villageId = req.user.villageId;
  const corrections = await villageStatsService.getCorrectionHistory(villageId);

  return sendSuccess(res, {
    data: {
      villageId,
      corrections: corrections.map((c) => ({
        id: String(c._id),
        villageId: c.villageId,
        fieldName: c.fieldName,
        originalValue: c.originalValue,
        previousValue: c.previousValue,
        correctedValue: c.correctedValue,
        correctionReason: c.correctionReason,
        updatedByName: c.updatedByNameSnapshot,
        updatedAt: c.updatedAt
      }))
    }
  });
}

export async function createStatisticCorrection(req, res) {
  const villageId = req.user.villageId;
  const { fieldName, correctedValue, correctionReason } = req.body;

  const result = await villageStatsService.recordCorrection({
    villageId,
    fieldName,
    correctedValue,
    correctionReason,
    officer: req.user
  });

  return sendSuccess(res, {
    statusCode: 201,
    message: 'Village statistic correction recorded without altering baseline Excel data.',
    data: {
      correction: {
        id: String(result.correction._id),
        villageId: result.correction.villageId,
        fieldName: result.correction.fieldName,
        originalValue: result.correction.originalValue,
        previousValue: result.correction.previousValue,
        correctedValue: result.correction.correctedValue,
        correctionReason: result.correction.correctionReason,
        updatedByName: result.correction.updatedByNameSnapshot,
        updatedAt: result.correction.updatedAt
      },
      statistics: result.statistics
    }
  });
}
