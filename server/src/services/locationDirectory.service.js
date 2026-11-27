import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import XLSX from 'xlsx';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.resolve(__dirname, '../../../data');
const DEFAULT_INDEX_DIR = path.join(DATA_DIR, 'location_index');
const DEFAULT_WORKBOOK_PATH = path.join(DATA_DIR, 'village_location_directory.xlsx');

function computeBucket(code, shardCount) {
  let hash = 0;
  const s = String(code);
  for (let i = 0; i < s.length; i++) {
    hash = (hash * 31 + s.charCodeAt(i)) >>> 0;
  }
  return String(hash % shardCount).padStart(2, '0');
}

class LRUCache {
  constructor(limit = 12) {
    this.limit = limit;
    this.map = new Map();
  }
  get(key) {
    if (!this.map.has(key)) return undefined;
    const val = this.map.get(key);
    this.map.delete(key);
    this.map.set(key, val);
    return val;
  }
  set(key, val) {
    if (this.map.has(key)) this.map.delete(key);
    else if (this.map.size >= this.limit) {
      const oldestKey = this.map.keys().next().value;
      this.map.delete(oldestKey);
    }
    this.map.set(key, val);
  }
}

export class LocationDirectoryService {
  constructor({ indexDir = DEFAULT_INDEX_DIR, workbookPath = DEFAULT_WORKBOOK_PATH } = {}) {
    this.indexDir = indexDir;
    this.workbookPath = workbookPath;
    this.mode = 'uninitialized';
    this.hierarchy = null;
    this.inMemoryVillagesBySubdistrict = null;
    this.inMemoryVillageByCode = null;
    this.subdistrictShardCache = new LRUCache(16);
    this.villageShardCache = new LRUCache(16);
    this.initPromise = null;
  }

  async ensureLoaded() {
    if (this.mode !== 'uninitialized') return;
    if (!this.initPromise) {
      this.initPromise = this._load();
    }
    await this.initPromise;
  }

  async _load() {
    const hierarchyPath = path.join(this.indexDir, 'hierarchy.json');
    try {
      const raw = await fs.readFile(hierarchyPath, 'utf8');
      this.hierarchy = JSON.parse(raw);
      this.mode = 'sharded_index';
      return;
    } catch {
      // Fall back to direct SheetJS parsing when index is absent (e.g., single-state workbook or test fixture)
    }

    const wb = XLSX.readFile(this.workbookPath);
    const sheetName = wb.SheetNames.includes('Villages') ? 'Villages' : wb.SheetNames[0];
    const rows = XLSX.utils.sheet_to_json(wb.Sheets[sheetName], { defval: '' });

    const statesMap = new Map();
    const districtsByState = {};
    const districtSeen = new Set();
    const subdistrictsByDistrict = {};
    const subdistrictSeen = new Set();
    const subdistrictMeta = {};
    const villagesBySubdistrict = {};
    const villageByCode = {};

    for (const row of rows) {
      const sc = String(row.state_code).trim();
      const sn = String(row.state_name).trim();
      const dc = String(row.district_code).trim();
      const dn = String(row.district_name).trim();
      const sdc = String(row.subdistrict_code).trim();
      const sdn = String(row.subdistrict_name).trim();
      const vc = String(row.village_code).trim();
      const vn = String(row.village_name).trim();

      if (!statesMap.has(sc)) statesMap.set(sc, { code: sc, name: sn });
      if (!districtSeen.has(dc)) {
        districtSeen.add(dc);
        if (!districtsByState[sc]) districtsByState[sc] = [];
        districtsByState[sc].push({ code: dc, name: dn, stateCode: sc });
      }
      if (!subdistrictSeen.has(sdc)) {
        subdistrictSeen.add(sdc);
        if (!subdistrictsByDistrict[dc]) subdistrictsByDistrict[dc] = [];
        subdistrictsByDistrict[dc].push({ code: sdc, name: sdn, districtCode: dc, stateCode: sc });
        subdistrictMeta[sdc] = {
          code: sdc,
          name: sdn,
          districtCode: dc,
          districtName: dn,
          stateCode: sc,
          stateName: sn
        };
      }
      if (!villagesBySubdistrict[sdc]) villagesBySubdistrict[sdc] = [];
      villagesBySubdistrict[sdc].push([vc, vn]);
      villageByCode[vc] = [vn, sdc];
    }

    const states = [...statesMap.values()].sort((a, b) => a.name.localeCompare(b.name));
    for (const list of Object.values(districtsByState)) list.sort((a, b) => a.name.localeCompare(b.name));
    for (const list of Object.values(subdistrictsByDistrict)) list.sort((a, b) => a.name.localeCompare(b.name));
    for (const list of Object.values(villagesBySubdistrict)) list.sort((a, b) => a[1].localeCompare(b[1]));

    this.hierarchy = {
      generatedAt: new Date().toISOString(),
      sourceWorkbook: path.basename(this.workbookPath),
      shardCount: 0,
      counts: {
        states: states.length,
        districts: districtSeen.size,
        subdistricts: subdistrictSeen.size,
        villages: rows.length
      },
      states,
      districtsByState,
      subdistrictsByDistrict,
      subdistrictMeta
    };
    this.inMemoryVillagesBySubdistrict = villagesBySubdistrict;
    this.inMemoryVillageByCode = villageByCode;
    this.mode = 'direct_sheetjs';
  }

  async getStatus() {
    await this.ensureLoaded();
    return {
      mode: this.mode,
      sourceWorkbook: this.hierarchy.sourceWorkbook,
      counts: this.hierarchy.counts
    };
  }

  async getStates() {
    await this.ensureLoaded();
    return this.hierarchy.states;
  }

  async getDistricts(stateCode) {
    await this.ensureLoaded();
    return this.hierarchy.districtsByState[String(stateCode).trim()] || [];
  }

  async getSubdistricts(districtCode) {
    await this.ensureLoaded();
    return this.hierarchy.subdistrictsByDistrict[String(districtCode).trim()] || [];
  }

  async getVillages(subdistrictCode, search = '') {
    await this.ensureLoaded();
    const sdc = String(subdistrictCode).trim();
    const meta = this.hierarchy.subdistrictMeta[sdc];
    if (!meta) return [];

    let pairs;
    if (this.mode === 'direct_sheetjs') {
      pairs = this.inMemoryVillagesBySubdistrict[sdc] || [];
    } else {
      const bucket = computeBucket(sdc, this.hierarchy.shardCount);
      let shardData = this.subdistrictShardCache.get(bucket);
      if (!shardData) {
        const shardPath = path.join(this.indexDir, 'by_subdistrict_bucket', `${bucket}.json`);
        shardData = JSON.parse(await fs.readFile(shardPath, 'utf8'));
        this.subdistrictShardCache.set(bucket, shardData);
      }
      pairs = shardData[sdc] || [];
    }

    const q = String(search || '').trim().toLowerCase();
    const filtered = q ? pairs.filter(([, name]) => name.toLowerCase().includes(q)) : pairs;

    return filtered.map(([code, name]) => ({
      code,
      name,
      subdistrictCode: sdc,
      districtCode: meta.districtCode,
      stateCode: meta.stateCode
    }));
  }

  async getVillageByCode(villageCode) {
    await this.ensureLoaded();
    const vc = String(villageCode ?? '').trim();
    if (!vc) return null;

    let entry;
    if (this.mode === 'direct_sheetjs') {
      entry = this.inMemoryVillageByCode[vc];
    } else {
      const bucket = computeBucket(vc, this.hierarchy.shardCount);
      let shardData = this.villageShardCache.get(bucket);
      if (!shardData) {
        const shardPath = path.join(this.indexDir, 'by_village_bucket', `${bucket}.json`);
        shardData = JSON.parse(await fs.readFile(shardPath, 'utf8'));
        this.villageShardCache.set(bucket, shardData);
      }
      entry = shardData[vc];
    }

    if (!entry) return null;
    const [villageName, subdistrictCode] = entry;
    const meta = this.hierarchy.subdistrictMeta[subdistrictCode];
    if (!meta) return null;

    return {
      state_code: meta.stateCode,
      state_name: meta.stateName,
      district_code: meta.districtCode,
      district_name: meta.districtName,
      subdistrict_code: meta.code,
      subdistrict_name: meta.name,
      village_code: vc,
      village_name: villageName
    };
  }
}

export const locationDirectoryService = new LocationDirectoryService();
