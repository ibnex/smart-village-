import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parquetReadObjects } from 'hyparquet';
import { compressors } from 'hyparquet-compressors';
import XLSX from 'xlsx';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.resolve(__dirname, '../data');
const RAW_DIR = path.join(DATA_DIR, 'raw');

function parseArgs(argv) {
  const args = {};
  for (let i = 0; i < argv.length; i++) {
    const token = argv[i];
    if (token.startsWith('--')) {
      const key = token.slice(2);
      const next = argv[i + 1];
      if (!next || next.startsWith('--')) {
        args[key] = true;
      } else {
        args[key] = next;
        i++;
      }
    }
  }
  return args;
}

async function readParquet(filename) {
  const buffer = await fs.readFile(path.join(RAW_DIR, filename));
  const arrayBuffer = buffer.buffer.slice(buffer.byteOffset, buffer.byteOffset + buffer.byteLength);
  return parquetReadObjects({ file: arrayBuffer, compressors });
}

function cleanStr(val) {
  return String(val ?? '').trim();
}

async function main() {
  const startMs = Date.now();
  const args = parseArgs(process.argv.slice(2));
  const stateFilterRaw = args.state ? cleanStr(args.state).toLowerCase() : null;
  const outputPath = args.output
    ? path.resolve(args.output)
    : path.join(DATA_DIR, 'village_location_directory.xlsx');

  const [statesRaw, districtsRaw, subdistrictsRaw, villagesRaw, villagesManifest] = await Promise.all([
    readParquet('states.parquet'),
    readParquet('districts.parquet'),
    readParquet('subdistricts.parquet'),
    readParquet('villages.parquet'),
    fs.readFile(path.join(RAW_DIR, 'villages.manifest.json'), 'utf8').then(JSON.parse)
  ]);

  const stateByCode = new Map();
  for (const s of statesRaw) {
    const code = cleanStr(s.state_code);
    const name = cleanStr(s.state_name);
    if (code && name) stateByCode.set(code, { state_code: code, state_name: name });
  }

  const districtByCode = new Map();
  for (const d of districtsRaw) {
    const code = cleanStr(d.district_code);
    const name = cleanStr(d.district_name);
    const stateCode = cleanStr(d.state_code);
    if (code && name && stateCode) {
      districtByCode.set(code, {
        state_code: stateCode,
        state_name: stateByCode.get(stateCode)?.state_name || cleanStr(d.state_name),
        district_code: code,
        district_name: name
      });
    }
  }

  const subdistrictByCode = new Map();
  for (const sd of subdistrictsRaw) {
    const code = cleanStr(sd.subdistrict_code);
    const name = cleanStr(sd.subdistrict_name);
    const districtCode = cleanStr(sd.district_code);
    const stateCode = cleanStr(sd.state_code);
    if (code && name && districtCode && stateCode) {
      subdistrictByCode.set(code, {
        state_code: stateCode,
        state_name: stateByCode.get(stateCode)?.state_name || cleanStr(sd.state_name),
        district_code: districtCode,
        district_name: districtByCode.get(districtCode)?.district_name || cleanStr(sd.district_name),
        subdistrict_code: code,
        subdistrict_name: name
      });
    }
  }

  const audit = {
    generatedAt: new Date().toISOString(),
    sourceObservedOn: villagesManifest.daily?.observed_on || null,
    stateFilter: args.state || 'ALL_INDIA',
    rawCounts: {
      states: statesRaw.length,
      districts: districtsRaw.length,
      subdistricts: subdistrictsRaw.length,
      villages: villagesRaw.length
    },
    excludedRecords: [],
    anomalies: {
      missingRequiredField: 0,
      duplicateVillageCode: 0,
      parentHierarchyMismatch: 0,
      unknownParentCode: 0
    }
  };

  const seenVillageCodes = new Set();
  const cleanVillages = [];
  const usedStates = new Map();
  const usedDistricts = new Map();
  const usedSubdistricts = new Map();

  for (const v of villagesRaw) {
    const stateCode = cleanStr(v.state_code);
    const districtCode = cleanStr(v.district_code);
    const subdistrictCode = cleanStr(v.subdistrict_code);
    const villageCode = cleanStr(v.village_code);
    const villageName = cleanStr(v.village_name);

    const stateRec = stateByCode.get(stateCode);
    const stateName = stateRec?.state_name || cleanStr(v.state_name);

    if (stateFilterRaw) {
      const matchesCode = stateCode.toLowerCase() === stateFilterRaw;
      const matchesName = stateName.toLowerCase() === stateFilterRaw;
      if (!matchesCode && !matchesName) continue;
    }

    if (!stateCode || !districtCode || !subdistrictCode || !villageCode || !villageName) {
      audit.anomalies.missingRequiredField++;
      if (audit.excludedRecords.length < 100) {
        audit.excludedRecords.push({ reason: 'MISSING_REQUIRED_FIELD', villageCode, villageName, stateCode, districtCode, subdistrictCode });
      }
      continue;
    }

    if (seenVillageCodes.has(villageCode)) {
      audit.anomalies.duplicateVillageCode++;
      if (audit.excludedRecords.length < 100) {
        audit.excludedRecords.push({ reason: 'DUPLICATE_VILLAGE_CODE', villageCode, villageName });
      }
      continue;
    }

    const distRec = districtByCode.get(districtCode);
    const subdistRec = subdistrictByCode.get(subdistrictCode);

    if (!stateRec || !distRec || !subdistRec) {
      audit.anomalies.unknownParentCode++;
      if (audit.excludedRecords.length < 100) {
        audit.excludedRecords.push({
          reason: 'UNKNOWN_PARENT_CODE',
          villageCode,
          villageName,
          stateCode,
          districtCode,
          subdistrictCode
        });
      }
      continue;
    }

    if (distRec.state_code !== stateCode || subdistRec.district_code !== districtCode) {
      audit.anomalies.parentHierarchyMismatch++;
      if (audit.excludedRecords.length < 100) {
        audit.excludedRecords.push({
          reason: 'PARENT_HIERARCHY_MISMATCH',
          villageCode,
          villageName,
          stateCode,
          districtCode,
          subdistrictCode
        });
      }
      continue;
    }

    seenVillageCodes.add(villageCode);

    const row = {
      state_code: stateRec.state_code,
      state_name: stateRec.state_name,
      district_code: distRec.district_code,
      district_name: distRec.district_name,
      subdistrict_code: subdistRec.subdistrict_code,
      subdistrict_name: subdistRec.subdistrict_name,
      village_code: villageCode,
      village_name: villageName
    };

    cleanVillages.push(row);
    usedStates.set(stateRec.state_code, stateRec);
    usedDistricts.set(distRec.district_code, distRec);
    usedSubdistricts.set(subdistRec.subdistrict_code, subdistRec);
  }

  // Deterministic ordering by official codes
  const numCmp = (a, b) => Number(a) - Number(b) || a.localeCompare(b);
  cleanVillages.sort(
    (a, b) =>
      numCmp(a.state_code, b.state_code) ||
      numCmp(a.district_code, b.district_code) ||
      numCmp(a.subdistrict_code, b.subdistrict_code) ||
      a.village_name.localeCompare(b.village_name) ||
      numCmp(a.village_code, b.village_code)
  );

  const statesList = [...usedStates.values()].sort((a, b) => a.state_name.localeCompare(b.state_name));
  const districtsList = [...usedDistricts.values()].sort(
    (a, b) => numCmp(a.state_code, b.state_code) || a.district_name.localeCompare(b.district_name)
  );
  const subdistrictsList = [...usedSubdistricts.values()].sort(
    (a, b) =>
      numCmp(a.state_code, b.state_code) ||
      numCmp(a.district_code, b.district_code) ||
      a.subdistrict_name.localeCompare(b.subdistrict_name)
  );

  const metadataRows = [
    { key: 'source_name', value: 'Local Government Directory (LGD), Ministry of Panchayati Raj, Government of India' },
    { key: 'official_portal', value: 'https://lgdirectory.gov.in/' },
    { key: 'archive_catalog_url', value: 'https://ramseraph.github.io/opendata/lgd/' },
    { key: 'license', value: 'Government Open Data License - India (GODL)' },
    { key: 'dataset_observed_on', value: villagesManifest.daily?.observed_on || 'unknown' },
    { key: 'generated_at', value: audit.generatedAt },
    { key: 'scope', value: audit.stateFilter },
    { key: 'states_count', value: String(statesList.length) },
    { key: 'districts_count', value: String(districtsList.length) },
    { key: 'subdistricts_count', value: String(subdistrictsList.length) },
    { key: 'villages_count', value: String(cleanVillages.length) }
  ];

  console.log(`Building Excel workbook (${cleanVillages.length} villages across ${statesList.length} states/UTs)...`);

  const wb = XLSX.utils.book_new();
  const villagesSheet = XLSX.utils.json_to_sheet(cleanVillages, {
    header: [
      'state_code',
      'state_name',
      'district_code',
      'district_name',
      'subdistrict_code',
      'subdistrict_name',
      'village_code',
      'village_name'
    ]
  });
  const statesSheet = XLSX.utils.json_to_sheet(statesList, { header: ['state_code', 'state_name'] });
  const districtsSheet = XLSX.utils.json_to_sheet(districtsList, {
    header: ['state_code', 'state_name', 'district_code', 'district_name']
  });
  const subdistrictsSheet = XLSX.utils.json_to_sheet(subdistrictsList, {
    header: ['state_code', 'state_name', 'district_code', 'district_name', 'subdistrict_code', 'subdistrict_name']
  });
  const metadataSheet = XLSX.utils.json_to_sheet(metadataRows, { header: ['key', 'value'] });

  XLSX.utils.book_append_sheet(wb, villagesSheet, 'Villages');
  XLSX.utils.book_append_sheet(wb, statesSheet, 'States');
  XLSX.utils.book_append_sheet(wb, districtsSheet, 'Districts');
  XLSX.utils.book_append_sheet(wb, subdistrictsSheet, 'Subdistricts');
  XLSX.utils.book_append_sheet(wb, metadataSheet, 'Metadata');

  XLSX.writeFile(wb, outputPath, { compression: true });

  audit.outputCounts = {
    states: statesList.length,
    districts: districtsList.length,
    subdistricts: subdistrictsList.length,
    villages: cleanVillages.length
  };
  audit.outputFile = path.basename(outputPath);
  audit.elapsedSeconds = Number(((Date.now() - startMs) / 1000).toFixed(2));

  const auditPath = path.join(DATA_DIR, 'location_directory_audit.json');
  await fs.writeFile(auditPath, JSON.stringify(audit, null, 2), 'utf8');

  const stat = await fs.stat(outputPath);
  console.log('\n=== LOCATION DIRECTORY BUILD COMPLETE ===');
  console.log({
    outputPath,
    fileSizeMB: Number((stat.size / (1024 * 1024)).toFixed(2)),
    ...audit.outputCounts,
    anomalies: audit.anomalies,
    elapsedSeconds: audit.elapsedSeconds
  });
  console.log(`Audit report written to: ${auditPath}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
