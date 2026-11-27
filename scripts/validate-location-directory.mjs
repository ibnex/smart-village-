import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import XLSX from 'xlsx';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DEFAULT_PATH = path.resolve(__dirname, '../data/village_location_directory.xlsx');

const REQUIRED_COLUMNS = [
  'state_code',
  'state_name',
  'district_code',
  'district_name',
  'subdistrict_code',
  'subdistrict_name',
  'village_code',
  'village_name'
];

async function main() {
  const filePath = process.argv[2] ? path.resolve(process.argv[2]) : DEFAULT_PATH;
  const startMs = Date.now();
  const stat = await fs.stat(filePath);

  console.log(`Validating workbook: ${filePath} (${(stat.size / (1024 * 1024)).toFixed(2)} MB)`);
  const wb = XLSX.readFile(filePath);

  console.log('Sheets found:', wb.SheetNames);
  if (!wb.SheetNames.includes('Villages')) {
    throw new Error('Missing required "Villages" sheet');
  }

  const rows = XLSX.utils.sheet_to_json(wb.Sheets.Villages, { defval: '' });
  if (rows.length === 0) {
    throw new Error('"Villages" sheet has 0 rows');
  }

  const actualColumns = Object.keys(rows[0]);
  const missingColumns = REQUIRED_COLUMNS.filter((c) => !actualColumns.includes(c));
  if (missingColumns.length > 0) {
    throw new Error(`Missing required columns: ${missingColumns.join(', ')}`);
  }

  const states = new Set();
  const districts = new Set();
  const subdistricts = new Set();
  const villageCodes = new Set();
  let duplicateCodes = 0;
  let blankCells = 0;

  for (const row of rows) {
    for (const col of REQUIRED_COLUMNS) {
      if (String(row[col] ?? '').trim() === '') blankCells++;
    }
    const vc = String(row.village_code).trim();
    if (villageCodes.has(vc)) duplicateCodes++;
    villageCodes.add(vc);
    states.add(String(row.state_code).trim());
    districts.add(String(row.district_code).trim());
    subdistricts.add(String(row.subdistrict_code).trim());
  }

  const elapsedSeconds = Number(((Date.now() - startMs) / 1000).toFixed(2));
  console.log('\n=== SHEETJS VALIDATION RESULT ===');
  console.log({
    status: duplicateCodes === 0 && blankCells === 0 ? 'PASS' : 'FAIL',
    rows: rows.length,
    uniqueStates: states.size,
    uniqueDistricts: districts.size,
    uniqueSubdistricts: subdistricts.size,
    uniqueVillages: villageCodes.size,
    duplicateCodes,
    blankCells,
    parseSeconds: elapsedSeconds,
    sampleFirstRow: rows[0],
    sampleLastRow: rows[rows.length - 1]
  });

  if (duplicateCodes > 0 || blankCells > 0) {
    process.exit(1);
  }
}

main().catch((err) => {
  console.error('VALIDATION FAILED:', err.message);
  process.exit(1);
});
