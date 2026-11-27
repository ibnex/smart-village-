import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Router } from 'express';
import { env } from '../config/env.js';
import { getDatabaseStatus } from '../config/db.js';
import { locationDirectoryService } from '../services/locationDirectory.service.js';
import { sendSuccess } from '../utils/apiResponse.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DIRECTORY_XLSX_PATH = path.resolve(__dirname, '../../../data/village_location_directory.xlsx');

const router = Router();

router.get('/', async (_req, res) => {
  let workbookPresent = false;
  let workbookSizeMB = null;
  let indexStatus = null;

  try {
    const stat = await fs.stat(DIRECTORY_XLSX_PATH);
    workbookPresent = stat.isFile();
    workbookSizeMB = Number((stat.size / (1024 * 1024)).toFixed(2));
  } catch {
    workbookPresent = false;
  }

  try {
    indexStatus = await locationDirectoryService.getStatus();
  } catch {
    indexStatus = { mode: 'unavailable' };
  }

  return sendSuccess(res, {
    message: 'Smart Village API is healthy',
    data: {
      status: 'ok',
      service: 'smart-village-api',
      environment: env.NODE_ENV,
      timestamp: new Date().toISOString(),
      uptimeSeconds: Math.floor(process.uptime()),
      database: {
        status: getDatabaseStatus()
      },
      locationDirectory: {
        workbookPresent,
        workbookSizeMB,
        ...indexStatus
      }
    }
  });
});

export default router;
