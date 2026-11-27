import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import XLSX from 'xlsx';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.resolve(__dirname, '../data');
const WORKBOOK_PATH = path.join(DATA_DIR, 'village_location_directory.xlsx');
const INDEX_DIR = path.join(DATA_DIR, 'location_index');
const SUBDIST_SHARD_DIR = path.join(INDEX_DIR, 'by_subdistrict_bucket');
const VILLAGE_SHARD_DIR = path.join(INDEX_DIR, 'by_village_bucket');

const SHARD_COUNT = 64;

function shardBucket(code) {
  let hash = 0;
  const s = String(code);
  for (let i = 0; i < s.length; i++) {
    hash = (hash * 31 + s.charCodeAt(i)) >>> 0;
  }
  return String(hash % SHARD_COUNT).padStart(2, '0');
}

async function main() {
  const startMs = Date.now();
  console.log(`Reading ${WORKBOOK_PATH} with SheetJS...`);
  const wb = XLSX.readFile(WORKBOOK_PATH);
  const rows = XLSX.utils.sheet_to_json(wb.Sheets.Villages, { defval: '' });

  await fs.rm(INDEX_DIR, { recursive: true, force: true });
  await fs.mkdir(SUBDIST_SHARD_DIR, { recursive: true });
  await fs.mkdir(VILLAGE_SHARD_DIR, { recursive: true });

  const statesMap = new Map();
  const districtsByState = {};
  const districtSeen = new Set();
  const subdistrictsByDistrict = {};
  const subdistrictSeen = new Set();
  const districtMeta = {};
  const subdistrictMeta = {};

  const subdistrictBuckets = Array.from({ length: SHARD_COUNT }, () => ({}));
  const villageBuckets = Array.from({ length: SHARD_COUNT }, () => ({}));

  for (const row of rows) {
    const sc = String(row.state_code).trim();
    const sn = String(row.state_name).trim();
    const dc = String(row.district_code).trim();
    const dn = String(row.district_name).trim();
    const sdc = String(row.subdistrict_code).trim();
    const sdn = String(row.subdistrict_name).trim();
    const vc = String(row.village_code).trim();
    const vn = String(row.village_name).trim();

    if (!statesMap.has(sc)) {
      statesMap.set(sc, { code: sc, name: sn });
    }

    if (!districtSeen.has(dc)) {
      districtSeen.add(dc);
      if (!districtsByState[sc]) districtsByState[sc] = [];
      districtsByState[sc].push({ code: dc, name: dn, stateCode: sc });
      districtMeta[dc] = { code: dc, name: dn, stateCode: sc, stateName: sn };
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

    const sdBucketIdx = Number(shardBucket(sdc));
    if (!subdistrictBuckets[sdBucketIdx][sdc]) subdistrictBuckets[sdBucketIdx][sdc] = [];
    subdistrictBuckets[sdBucketIdx][sdc].push([vc, vn]);

    const vBucketIdx = Number(shardBucket(vc));
    villageBuckets[vBucketIdx][vc] = [vn, sdc];
  }

  const states = [...statesMap.values()].sort((a, b) => a.name.localeCompare(b.name));
  for (const arr of Object.values(districtsByState)) arr.sort((a, b) => a.name.localeCompare(b.name));
  for (const arr of Object.values(subdistrictsByDistrict)) arr.sort((a, b) => a.name.localeCompare(b.name));

  const hierarchy = {
    generatedAt: new Date().toISOString(),
    sourceWorkbook: path.basename(WORKBOOK_PATH),
    shardCount: SHARD_COUNT,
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

  await fs.writeFile(path.join(INDEX_DIR, 'hierarchy.json'), JSON.stringify(hierarchy), 'utf8');

  await Promise.all(
    subdistrictBuckets.map((bucketObj, i) => {
      for (const list of Object.values(bucketObj)) {
        list.sort((a, b) => a[1].localeCompare(b[1]));
      }
      const fname = `${String(i).padStart(2, '0')}.json`;
      return fs.writeFile(path.join(SUBDIST_SHARD_DIR, fname), JSON.stringify(bucketObj), 'utf8');
    })
  );

  await Promise.all(
    villageBuckets.map((bucketObj, i) => {
      const fname = `${String(i).padStart(2, '0')}.json`;
      return fs.writeFile(path.join(VILLAGE_SHARD_DIR, fname), JSON.stringify(bucketObj), 'utf8');
    })
  );

  const elapsed = Number(((Date.now() - startMs) / 1000).toFixed(2));
  console.log('=== SHEETJS LOCATION INDEX BUILT ===');
  console.log({ ...hierarchy.counts, shardCount: SHARD_COUNT, elapsedSeconds: elapsed });
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
