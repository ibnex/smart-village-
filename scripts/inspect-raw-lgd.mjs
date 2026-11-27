import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parquetReadObjects } from 'hyparquet';
import { compressors } from 'hyparquet-compressors';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const RAW_DIR = path.resolve(__dirname, '../data/raw');

async function readParquet(filename) {
  const filePath = path.join(RAW_DIR, filename);
  const buffer = await fs.readFile(filePath);
  const arrayBuffer = buffer.buffer.slice(buffer.byteOffset, buffer.byteOffset + buffer.byteLength);
  return parquetReadObjects({ file: arrayBuffer, compressors });
}

async function main() {
  const [states, districts, subdistricts, villages] = await Promise.all([
    readParquet('states.parquet'),
    readParquet('districts.parquet'),
    readParquet('subdistricts.parquet'),
    readParquet('villages.parquet')
  ]);

  console.log('=== RAW OFFICIAL LGD COUNTS ===');
  console.log({
    states: states.length,
    districts: districts.length,
    subdistricts: subdistricts.length,
    villages: villages.length
  });

  const stateMap = new Map(states.map((s) => [String(s.state_code).trim(), s]));
  const districtMap = new Map(districts.map((d) => [String(d.district_code).trim(), d]));
  const subdistrictMap = new Map(subdistricts.map((sd) => [String(sd.subdistrict_code).trim(), sd]));

  const statusCounts = {};
  const categoryCounts = {};
  const perStateCounts = {};
  const anomalies = {
    missingStateCode: 0,
    missingDistrictCode: 0,
    missingSubdistrictCode: 0,
    missingVillageCode: 0,
    missingVillageName: 0,
    unknownStateRef: 0,
    unknownDistrictRef: 0,
    unknownSubdistrictRef: 0,
    parentMismatchDistrictState: 0,
    parentMismatchSubdistrictDistrict: 0,
    duplicateVillageCodes: 0
  };

  const seenVillageCodes = new Set();

  for (const v of villages) {
    const sc = String(v.state_code ?? '').trim();
    const dc = String(v.district_code ?? '').trim();
    const sdc = String(v.subdistrict_code ?? '').trim();
    const vc = String(v.village_code ?? '').trim();
    const vn = String(v.village_name ?? '').trim();
    const status = String(v.village_status ?? 'NULL').trim();
    const cat = String(v.village_category ?? 'NULL').trim();

    statusCounts[status] = (statusCounts[status] || 0) + 1;
    categoryCounts[cat] = (categoryCounts[cat] || 0) + 1;

    if (!sc) anomalies.missingStateCode++;
    if (!dc) anomalies.missingDistrictCode++;
    if (!sdc) anomalies.missingSubdistrictCode++;
    if (!vc) anomalies.missingVillageCode++;
    if (!vn) anomalies.missingVillageName++;

    if (vc) {
      if (seenVillageCodes.has(vc)) anomalies.duplicateVillageCodes++;
      seenVillageCodes.add(vc);
    }

    const st = stateMap.get(sc);
    const dt = districtMap.get(dc);
    const sdt = subdistrictMap.get(sdc);

    if (sc && !st) anomalies.unknownStateRef++;
    if (dc && !dt) anomalies.unknownDistrictRef++;
    if (sdc && !sdt) anomalies.unknownSubdistrictRef++;
    if (dt && String(dt.state_code).trim() !== sc) anomalies.parentMismatchDistrictState++;
    if (sdt && String(sdt.district_code).trim() !== dc) anomalies.parentMismatchSubdistrictDistrict++;

    const stateLabel = `${sc} - ${v.state_name || st?.state_name || 'UNKNOWN'}`;
    perStateCounts[stateLabel] = (perStateCounts[stateLabel] || 0) + 1;
  }

  console.log('\n=== VILLAGE STATUS BREAKDOWN ===');
  console.log(statusCounts);
  console.log('\n=== VILLAGE CATEGORY BREAKDOWN ===');
  console.log(categoryCounts);
  console.log('\n=== INTEGRITY ANOMALIES ===');
  console.log(anomalies);
  console.log('\n=== SAMPLE VILLAGE ROWS (first 3) ===');
  console.log(villages.slice(0, 3));
  console.log('\n=== STATE VILLAGE COUNTS (sorted by state_code) ===');
  Object.entries(perStateCounts)
    .sort((a, b) => Number(a[0].split(' - ')[0]) - Number(b[0].split(' - ')[0]))
    .forEach(([k, count]) => console.log(`  ${k}: ${count}`));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
