import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { StatisticCorrection } from '../models/StatisticCorrection.js';
import { STATISTIC_FIELDS } from '../utils/enums.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DEFAULT_STATS_INDEX_DIR = path.resolve(__dirname, '../../../data/stats_index');
const DEFAULT_MATCHED_STATS_PATH = path.resolve(__dirname, '../../../data/village_statistics_matched.json');
const SHARD_COUNT = 64;
const MAX_CACHED_SHARDS = 16;

function computeShardId(villageCode) {
  let hash = 0;
  const s = String(villageCode || '').trim();
  for (let i = 0; i < s.length; i++) {
    hash = (hash * 31 + s.charCodeAt(i)) >>> 0;
  }
  return String(hash % SHARD_COUNT).padStart(2, '0');
}

function decodeTuple(val) {
  if (Array.isArray(val) && val.length >= 6) {
    return {
      totalPopulation: val[0],
      totalHouseholds: val[1],
      malePopulation: val[2],
      femalePopulation: val[3],
      hospitalsCount: val[4],
      schoolsCount: val[5]
    };
  }
  if (val && typeof val === 'object') return val;
  return null;
}

export class VillageStatsService {
  constructor({
    statsIndexDir = DEFAULT_STATS_INDEX_DIR,
    matchedStatsPath = DEFAULT_MATCHED_STATS_PATH,
    useShardedIndex = true
  } = {}) {
    this.statsIndexDir = statsIndexDir;
    this.matchedStatsPath = matchedStatsPath;
    this.useShardedIndex = useShardedIndex && statsIndexDir !== null;
    this.baselineByVillageCode = new Map();
    this.shardCache = new Map();
    this.meta = null;
    this.mode = null; // 'sharded' | 'json' | 'none'
    this.loaded = false;
    this.sourceFileAvailable = false;
  }

  async ensureLoaded() {
    if (this.loaded) return;

    // 1. Prefer low-RAM 64-shard pan-India stats index when available (unless custom matchedStatsPath was explicitly passed)
    const isCustomJsonOnly = this.matchedStatsPath !== DEFAULT_MATCHED_STATS_PATH;
    if (this.useShardedIndex && !isCustomJsonOnly) {
      try {
        const metaRaw = await fs.readFile(path.join(this.statsIndexDir, 'meta.json'), 'utf8');
        this.meta = JSON.parse(metaRaw);
        this.mode = 'sharded';
        this.sourceFileAvailable = true;
        this.loaded = true;
        return;
      } catch {
        // Fall through to single-file matched JSON
      }
    }

    // 2. Fallback to single-file matched JSON
    try {
      const raw = JSON.parse(await fs.readFile(this.matchedStatsPath, 'utf8'));
      const records = Array.isArray(raw.records) ? raw.records : [];
      for (const rec of records) {
        if (rec.village_code && rec.statistics) {
          this.baselineByVillageCode.set(String(rec.village_code).trim(), rec.statistics);
        }
      }
      this.mode = 'json';
      this.sourceFileAvailable = true;
    } catch {
      this.mode = 'none';
      this.sourceFileAvailable = false;
    }
    this.loaded = true;
  }

  async loadShard(shardId) {
    if (this.shardCache.has(shardId)) {
      const cached = this.shardCache.get(shardId);
      this.shardCache.delete(shardId);
      this.shardCache.set(shardId, cached);
      return cached;
    }

    try {
      const shardPath = path.join(this.statsIndexDir, `shard_${shardId}.json`);
      const parsed = JSON.parse(await fs.readFile(shardPath, 'utf8'));
      if (this.shardCache.size >= MAX_CACHED_SHARDS) {
        const oldestKey = this.shardCache.keys().next().value;
        this.shardCache.delete(oldestKey);
      }
      this.shardCache.set(shardId, parsed);
      return parsed;
    } catch {
      return {};
    }
  }

  async getBaselineForVillage(villageId) {
    await this.ensureLoaded();
    const key = String(villageId || '').trim();
    if (!key) return null;

    if (this.mode === 'sharded') {
      const shard = await this.loadShard(computeShardId(key));
      return decodeTuple(shard[key]);
    }
    return this.baselineByVillageCode.get(key) || null;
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
export { computeShardId };
