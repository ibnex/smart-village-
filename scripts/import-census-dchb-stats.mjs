import { execFileSync } from 'node:child_process';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parquetReadObjects } from 'hyparquet';
import { compressors } from 'hyparquet-compressors';
import XLSX from 'xlsx';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.resolve(__dirname, '../data');
const RAW_DIR = path.join(DATA_DIR, 'raw');
const PYTHON_EXTRACTOR = path.join(__dirname, 'extract-dchb-columns.py');

function normalizeCode(val) {
  const s = String(val ?? '').trim();
  if (!s || s === '0') return '';
  return s.replace(/^0+/, '') || '0';
}

function streamExtractDchbRows(inputPath) {
  const stdout = execFileSync('python', [PYTHON_EXTRACTOR, inputPath], {
    encoding: 'utf8',
    maxBuffer: 128 * 1024 * 1024
  });
  return stdout
    .split(/\r?\n/)
    .filter(Boolean)
    .map((line) => JSON.parse(line));
}

async function readLgdVillages() {
  const buf = await fs.readFile(path.join(RAW_DIR, 'villages.parquet'));
  const ab = buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
  return parquetReadObjects({ file: ab, compressors });
}

async function main() {
  const startMs = Date.now();
  const inputFiles = process.argv.slice(2).length
    ? process.argv.slice(2).map((p) => path.resolve(p))
    : [path.join(RAW_DIR, 'DH_2011_DCHB_Village_Release_2900.xlsx')];

  console.log('Loading official LGD villages for Census 2011 code reconciliation...');
  const lgdVillages = await readLgdVillages();

  // Map normalized Census 2011 village code -> array of LGD village records (never assume uniqueness blindly!)
  const lgdByCensus2011 = new Map();
  for (const v of lgdVillages) {
    const c11 = normalizeCode(v.village_census_2011_code);
    if (!c11) continue;
    if (!lgdByCensus2011.has(c11)) lgdByCensus2011.set(c11, []);
    lgdByCensus2011.get(c11).push({
      state_code: String(v.state_code).trim(),
      state_name: String(v.state_name).trim(),
      district_code: String(v.district_code).trim(),
      district_name: String(v.district_name).trim(),
      subdistrict_code: String(v.subdistrict_code).trim(),
      subdistrict_name: String(v.subdistrict_name).trim(),
      village_code: String(v.village_code).trim(),
      village_name: String(v.village_name).trim(),
      census_2011_code: c11
    });
  }

  const matchedRecords = [];
  const unmatchedRecords = [];
  const ambiguousRecords = [];
  const seenLgdCodes = new Set();

  for (const inputPath of inputFiles) {
    console.log(`Streaming official Census 2011 DCHB workbook: ${path.basename(inputPath)}...`);
    const rows = streamExtractDchbRows(inputPath);
    console.log(`Extracted ${rows.length} raw Census 2011 village rows.`);

    for (const r of rows) {
      const stateCode = normalizeCode(r.stateCode);
      const censusCode = normalizeCode(r.censusCode);
      const srcVillageName = String(r.villageName ?? '').trim();
      if (!censusCode || !srcVillageName) continue;

      const totalHouseholds = r.totalHouseholds;
      const totalPopulation = r.totalPopulation;
      const malePopulation = r.malePopulation;
      const femalePopulation = r.femalePopulation;
      const schoolsCount = r.schoolsCount;
      const hospitalsCount = r.hospitalsCount;

      const candidates = (lgdByCensus2011.get(censusCode) || []).filter(
        (c) => !stateCode || normalizeCode(c.state_code) === stateCode
      );

      if (candidates.length === 1) {
        const lgd = candidates[0];
        if (seenLgdCodes.has(lgd.village_code)) continue;
        seenLgdCodes.add(lgd.village_code);

        matchedRecords.push({
          matchMethod: 'EXACT_CENSUS_2011_CODE',
          census_2011_code: censusCode,
          village_code: lgd.village_code,
          village_name: lgd.village_name,
          subdistrict_code: lgd.subdistrict_code,
          subdistrict_name: lgd.subdistrict_name,
          district_code: lgd.district_code,
          district_name: lgd.district_name,
          state_code: lgd.state_code,
          state_name: lgd.state_name,
          statistics: {
            totalPopulation,
            totalHouseholds,
            malePopulation,
            femalePopulation,
            hospitalsCount,
            schoolsCount
          }
        });
      } else if (candidates.length > 1) {
        ambiguousRecords.push({
          excelRowNumber: r.row,
          census_2011_code: censusCode,
          sourceVillageName: srcVillageName,
          sourceDistrict: r.districtName,
          sourceSubdistrict: r.subdistrictName,
          candidateLgdCodes: candidates.map((c) => `${c.village_code}:${c.village_name}`)
        });
      } else {
        unmatchedRecords.push({
          excelRowNumber: r.row,
          census_2011_code: censusCode,
          sourceVillageName: srcVillageName,
          sourceDistrict: r.districtName,
          sourceSubdistrict: r.subdistrictName,
          reason: 'CENSUS_2011_CODE_NOT_IN_CURRENT_LGD'
        });
      }
    }
  }

  matchedRecords.sort(
    (a, b) =>
      Number(a.state_code) - Number(b.state_code) ||
      a.district_name.localeCompare(b.district_name) ||
      a.subdistrict_name.localeCompare(b.subdistrict_name) ||
      a.village_name.localeCompare(b.village_name)
  );

  // 1. Write clean standardized Excel workbook: data/village_statistics.xlsx
  const excelRows = matchedRecords.map((rec) => ({
    state_code: rec.state_code,
    state_name: rec.state_name,
    district_code: rec.district_code,
    district_name: rec.district_name,
    subdistrict_code: rec.subdistrict_code,
    subdistrict_name: rec.subdistrict_name,
    village_code: rec.village_code,
    census_2011_code: rec.census_2011_code,
    village_name: rec.village_name,
    total_population: rec.statistics.totalPopulation,
    total_households: rec.statistics.totalHouseholds,
    male_population: rec.statistics.malePopulation,
    female_population: rec.statistics.femalePopulation,
    number_of_hospitals: rec.statistics.hospitalsCount,
    number_of_schools: rec.statistics.schoolsCount
  }));

  const metadataRows = [
    { key: 'source_name', value: 'Census of India 2011 — District Census Handbook (DCHB) Village Directory, Office of the Registrar General & Census Commissioner, India' },
    { key: 'source_url', value: 'https://censusindia.gov.in/nada/index.php/catalog/624/download/2146/DH_2011_DCHB_Village_Release_2900.xlsx' },
    { key: 'license', value: 'Government Open Data License - India (GODL)' },
    { key: 'download_date', value: '2026-11-25' },
    { key: 'matching_method', value: 'Exact official Census 2011 Village Code -> Official LGD village_code (zero silent name guessing)' },
    { key: 'schools_definition', value: 'Sum of Govt & Private Pre-Primary, Primary, Middle, Secondary, Senior Secondary, and Schools for Disabled' },
    { key: 'hospitals_definition', value: 'Sum of CHC, PHC, PHSC, Maternity & Child Welfare, TB Clinic, Allopathic/Alternative Hospital, Dispensary, Mobile Health Clinic, Family Welfare Centre, and Non-Govt Out/In-Patient & Charitable Medical Facilities' },
    { key: 'matched_villages', value: String(matchedRecords.length) },
    { key: 'ambiguous_excluded', value: String(ambiguousRecords.length) },
    { key: 'unmatched_excluded', value: String(unmatchedRecords.length) }
  ];

  const outWb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(outWb, XLSX.utils.json_to_sheet(excelRows), 'Village_Statistics');
  XLSX.utils.book_append_sheet(outWb, XLSX.utils.json_to_sheet(metadataRows), 'Metadata');

  const outXlsxPath = path.join(DATA_DIR, 'village_statistics.xlsx');
  XLSX.writeFile(outWb, outXlsxPath, { compression: true });

  // 2. Write matched JSON consumed directly by server VillageStatsService
  const matchedJsonPath = path.join(DATA_DIR, 'village_statistics_matched.json');
  await fs.writeFile(
    matchedJsonPath,
    JSON.stringify(
      {
        generatedAt: new Date().toISOString(),
        source: 'Census of India 2011 DCHB Village Directory (Karnataka — Series 30)',
        matchedCount: matchedRecords.length,
        records: matchedRecords
      },
      null,
      2
    ),
    'utf8'
  );

  // 3. Write transparent reconciliation report
  const reportPath = path.join(DATA_DIR, 'village_reconciliation_report.json');
  await fs.writeFile(
    reportPath,
    JSON.stringify(
      {
        generatedAt: new Date().toISOString(),
        sourceFiles: inputFiles.map((f) => path.basename(f)),
        summary: {
          matchedCount: matchedRecords.length,
          ambiguousCount: ambiguousRecords.length,
          unmatchedCount: unmatchedRecords.length
        },
        ambiguousSample: ambiguousRecords.slice(0, 50),
        unmatchedSample: unmatchedRecords.slice(0, 50)
      },
      null,
      2
    ),
    'utf8'
  );

  const stat = await fs.stat(outXlsxPath);
  const elapsed = Number(((Date.now() - startMs) / 1000).toFixed(2));
  console.log('\n=== OFFICIAL CENSUS 2011 VILLAGE STATISTICS IMPORT COMPLETE ===');
  console.log({
    excelWorkbook: outXlsxPath,
    excelSizeMB: Number((stat.size / 1048576).toFixed(2)),
    matchedVillages: matchedRecords.length,
    ambiguousExcluded: ambiguousRecords.length,
    unmatchedExcluded: unmatchedRecords.length,
    elapsedSeconds: elapsed,
    sampleRecord: matchedRecords[0]
  });
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
