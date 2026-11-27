import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { StatisticCorrection } from '../models/StatisticCorrection.js';
import { STATISTIC_FIELDS } from '../utils/enums.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DEFAULT_MATCHED_STATS_PATH = path.resolve(__dirname, '../../../data/village_statistics_matched.json');

export class VillageStatsService {
  constructor({ matchedStatsPath = DEFAULT_MATCHED_STATS_PATH } = {}) {
    this.matchedStatsPath = matchedStatsPath;
    this.baselineByVillageCode = new Map();
    this.loaded = false;
    this.sourceFileAvailable = false;
  }

  async ensureLoaded() {
    if (this.loaded) return;
    try {
      const raw = JSON.parse(await fs.readFile(this.matchedStatsPath, 'utf8'));
      const records = Array.isArray(raw.records) ? raw.records : [];
      for (const rec of records) {
        if (rec.village_code && rec.statistics) {
          this.baselineByVillageCode.set(String(rec.village_code).trim(), rec.statistics);
        }
      }
      this.sourceFileAvailable = true;
    } catch {
      this.sourceFileAvailable = false;
    }
    this.loaded = true;
  }

  async getBaselineForVillage(villageId) {
    await this.ensureLoaded();
    return this.baselineByVillageCode.get(String(villageId).trim()) || null;
  }

  async getEffectiveStatistics(villageId) {
    const baseline = await this.getBaselineForVillage(villageId);
    const corrections = await StatisticCorrection.find({ villageId })
      .sort({ updatedAt: -1 })
      .lean();

    const latestByField = new Map();
    for (const c of corrections) {
      if (!latestByField.has(c.fieldName)) {
        latestByField.set(c.fieldName, c);
      }
    }

    const fields = {};
    for (const fieldName of STATISTIC_FIELDS) {
      const originalValue = baseline && baseline[fieldName] !== undefined ? baseline[fieldName] : null;
      const latest = latestByField.get(fieldName);
      fields[fieldName] = {
        fieldName,
        originalValue,
        currentValue: latest ? latest.correctedValue : originalValue,
        isCorrected: Boolean(latest),
        lastUpdatedAt: latest?.updatedAt || null,
        lastReason: latest?.correctionReason || null,
        updatedByName: latest?.updatedByNameSnapshot || null
      };
    }

    const totalPop = fields.totalPopulation.currentValue;
    const households = fields.totalHouseholds.currentValue;
    const male = fields.malePopulation.currentValue;
    const female = fields.femalePopulation.currentValue;

    return {
      villageId,
      hasBaselineData: Boolean(baseline),
      hasAnyData: Object.values(fields).some((f) => f.currentValue !== null),
      fields,
      derived: {
        averageHouseholdSize:
          typeof totalPop === 'number' && typeof households === 'number' && households > 0
            ? Number((totalPop / households).toFixed(2))
            : null,
        sexRatio:
          typeof male === 'number' && typeof female === 'number' && male > 0
            ? Math.round((female / male) * 1000)
            : null
      }
    };
  }

  async recordCorrection({ villageId, fieldName, correctedValue, correctionReason, officer }) {
    const currentSnapshot = await this.getEffectiveStatistics(villageId);
    const fieldState = currentSnapshot.fields[fieldName];

    const correction = await StatisticCorrection.create({
      villageId,
      fieldName,
      originalValue: fieldState.originalValue,
      previousValue: fieldState.currentValue,
      correctedValue,
      correctionReason,
      updatedBy: officer.id,
      updatedByNameSnapshot: officer.name
    });

    const updatedStatistics = await this.getEffectiveStatistics(villageId);
    return { correction, statistics: updatedStatistics };
  }

  async getCorrectionHistory(villageId) {
    return StatisticCorrection.find({ villageId }).sort({ updatedAt: -1 }).lean();
  }
}

export const villageStatsService = new VillageStatsService();
