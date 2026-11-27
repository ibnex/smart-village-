import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import XLSX from 'xlsx';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.resolve(__dirname, '../data');

const DEFAULT_DIRECTORY_XLSX = path.join(DATA_DIR, 'village_location_directory.xlsx');
const DEFAULT_STATS_XLSX = path.join(DATA_DIR, 'village_statistics.xlsx');
const DEFAULT_OVERRIDES_JSON = path.join(DATA_DIR, 'manual_village_overrides.json');
const DEFAULT_REPORT_JSON = path.join(DATA_DIR, 'village_reconciliation_report.json');
const DEFAULT_MATCHED_JSON = path.join(DATA_DIR, 'village_statistics_matched.json');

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

function normalizeText(value) {
  return String(value ?? '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ');
}

function normalizeHeader(header) {
  return normalizeText(header).replace(/\s+/g, '_');
}

const COLUMN_ALIASES = {
  village_code: ['village_code', 'lgd_code', 'lgd_village_code', 'village_id'],
  state_name: ['state_name', 'state'],
  district_name: ['district_name', 'district'],
  subdistrict_name: ['subdistrict_name', 'sub_district_name', 'sub_district', 'taluk', 'taluka', 'tehsil', 'block'],
  village_name: ['village_name', 'village', 'name'],
  total_population: ['total_population', 'population', 'tot_p', 'total_pop'],
  total_households: ['total_households', 'households', 'no_hh', 'hh'],
  male_population: ['male_population', 'male', 'tot_m', 'males'],
  female_population: ['female_population', 'female', 'tot_f', 'females'],
  hospitals_count: ['number_of_hospitals', 'hospitals_count', 'hospitals', 'hospital_count'],
  schools_count: ['number_of_schools', 'schools_count', 'schools', 'school_count']
};

function mapRowColumns(rawRow) {
  const normalizedEntries = Object.entries(rawRow).map(([k, v]) => [normalizeHeader(k), v]);
  const mapped = {};

  for (const [canonical, aliases] of Object.entries(COLUMN_ALIASES)) {
    for (const [normKey, val] of normalizedEntries) {
      if (aliases.includes(normKey)) {
        mapped[canonical] = val;
        break;
      }
    }
  }
  return mapped;
}

function parseNonNegativeInt(value) {
  if (value === undefined || value === null || String(value).trim() === '') return null;
  const cleaned = String(value).replace(/,/g, '').trim();
  const num = Number(cleaned);
  if (!Number.isFinite(num) || num < 0 || !Number.isInteger(num)) {
    return NaN;
  }
  return num;
}

async function fileExists(p) {
  try {
    await fs.access(p);
    return true;
  } catch {
    return false;
  }
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const directoryPath = args.directory ? path.resolve(args.directory) : DEFAULT_DIRECTORY_XLSX;
  const statsPath = args.input ? path.resolve(args.input) : DEFAULT_STATS_XLSX;
  const overridesPath = args.overrides ? path.resolve(args.overrides) : DEFAULT_OVERRIDES_JSON;
  const reportPath = args.report ? path.resolve(args.report) : DEFAULT_REPORT_JSON;
  const matchedPath = args.matched ? path.resolve(args.matched) : DEFAULT_MATCHED_JSON;
  const stateFilter = args.state ? normalizeText(args.state) : null;
  const districtFilter = args.district ? normalizeText(args.district) : null;

  if (!(await fileExists(directoryPath))) {
    console.error(`Location directory workbook not found: ${directoryPath}`);
    console.error('Run "npm run build-directory" first.');
    process.exit(1);
  }

  if (!(await fileExists(statsPath))) {
    console.error(`Village statistics Excel file not found: ${statsPath}`);
    console.error('Place your existing village statistics Excel file at data/village_statistics.xlsx or pass --input <path>.');
    process.exit(2);
  }

  let manualOverrides = {};
  if (await fileExists(overridesPath)) {
    const rawOverrides = JSON.parse(await fs.readFile(overridesPath, 'utf8'));
    manualOverrides = rawOverrides.mappings || {};
  }

  console.log(`Reading official location directory from ${directoryPath}...`);
  const dirWb = XLSX.readFile(directoryPath);
  const dirSheetName = dirWb.SheetNames.includes('Villages') ? 'Villages' : dirWb.SheetNames[0];
  const dirRows = XLSX.utils.sheet_to_json(dirWb.Sheets[dirSheetName], { defval: '' });

  const byCode = new Map();
  const byName = new Map();

  for (const row of dirRows) {
    const record = {
      state_code: String(row.state_code).trim(),
      state_name: String(row.state_name).trim(),
      district_code: String(row.district_code).trim(),
      district_name: String(row.district_name).trim(),
      subdistrict_code: String(row.subdistrict_code).trim(),
      subdistrict_name: String(row.subdistrict_name).trim(),
      village_code: String(row.village_code).trim(),
      village_name: String(row.village_name).trim()
    };

    if (stateFilter && normalizeText(record.state_name) !== stateFilter && record.state_code !== args.state) {
      continue;
    }
    if (districtFilter && normalizeText(record.district_name) !== districtFilter && record.district_code !== args.district) {
      continue;
    }

    byCode.set(record.village_code, record);
    const nameKey = normalizeText(record.village_name);
    if (!byName.has(nameKey)) byName.set(nameKey, []);
    byName.get(nameKey).push(record);
  }

  console.log(`Indexed ${byCode.size} official LGD villages in scope.`);

  console.log(`Reading village statistics from ${statsPath}...`);
  const statsWb = XLSX.readFile(statsPath);
  const statsRows = XLSX.utils.sheet_to_json(statsWb.Sheets[statsWb.SheetNames[0]], { defval: '' });

  const matched = [];
  const ambiguous = [];
  const unmatched = [];
  const validationWarnings = [];
  const seenMatchedCodes = new Set();

  statsRows.forEach((rawRow, idx) => {
    const excelRowNumber = idx + 2;
    const row = mapRowColumns(rawRow);
    const villageName = String(row.village_name ?? '').trim();
    const rawCode = String(row.village_code ?? '').trim();

    if (!villageName && !rawCode) {
      validationWarnings.push({ excelRowNumber, issue: 'EMPTY_ROW_SKIPPED' });
      return;
    }

    const stats = {
      totalPopulation: parseNonNegativeInt(row.total_population),
      totalHouseholds: parseNonNegativeInt(row.total_households),
      malePopulation: parseNonNegativeInt(row.male_population),
      femalePopulation: parseNonNegativeInt(row.female_population),
      hospitalsCount: parseNonNegativeInt(row.hospitals_count),
      schoolsCount: parseNonNegativeInt(row.schools_count)
    };

    const rowAnomalies = [];
    for (const [k, v] of Object.entries(stats)) {
      if (Number.isNaN(v)) rowAnomalies.push(`Invalid non-negative integer for ${k}`);
    }
    if (
      Number.isInteger(stats.totalPopulation) &&
      Number.isInteger(stats.malePopulation) &&
      Number.isInteger(stats.femalePopulation) &&
      stats.malePopulation + stats.femalePopulation !== stats.totalPopulation
    ) {
      rowAnomalies.push(
        `malePopulation (${stats.malePopulation}) + femalePopulation (${stats.femalePopulation}) != totalPopulation (${stats.totalPopulation})`
      );
    }

    const overrideKey = `${excelRowNumber}:${normalizeText(villageName)}`;
    const overrideCode = manualOverrides[overrideKey] || manualOverrides[villageName];

    let target = null;
    let matchMethod = null;

    if (overrideCode && byCode.has(String(overrideCode).trim())) {
      target = byCode.get(String(overrideCode).trim());
      matchMethod = 'MANUAL_OVERRIDE';
    } else if (rawCode && byCode.has(rawCode)) {
      target = byCode.get(rawCode);
      matchMethod = 'EXACT_LGD_CODE';
    } else {
      const candidates = byName.get(normalizeText(villageName)) || [];
      let filtered = candidates;

      if (row.state_name) {
        const stNorm = normalizeText(row.state_name);
        filtered = filtered.filter((c) => normalizeText(c.state_name) === stNorm);
      }
      if (row.district_name) {
        const dtNorm = normalizeText(row.district_name);
        filtered = filtered.filter((c) => normalizeText(c.district_name) === dtNorm);
      }
      if (row.subdistrict_name) {
        const sdtNorm = normalizeText(row.subdistrict_name);
        filtered = filtered.filter((c) => normalizeText(c.subdistrict_name) === sdtNorm);
      }

      if (filtered.length === 1) {
        target = filtered[0];
        matchMethod = row.subdistrict_name || row.district_name ? 'EXACT_HIERARCHY_NAME' : 'UNIQUE_NAME_IN_SCOPE';
      } else if (filtered.length > 1) {
        ambiguous.push({
          excelRowNumber,
          overrideKey,
          sourceVillageName: villageName,
          sourceContext: {
            state: row.state_name || null,
            district: row.district_name || null,
            subdistrict: row.subdistrict_name || null
          },
          candidateCount: filtered.length,
          candidates: filtered.slice(0, 15).map((c) => ({
            village_code: c.village_code,
            village_name: c.village_name,
            subdistrict_name: c.subdistrict_name,
            district_name: c.district_name,
            state_name: c.state_name
          }))
        });
        return;
      } else {
        unmatched.push({
          excelRowNumber,
          overrideKey,
          sourceVillageName: villageName,
          sourceVillageCode: rawCode || null,
          sourceContext: {
            state: row.state_name || null,
            district: row.district_name || null,
            subdistrict: row.subdistrict_name || null
          },
          reason: 'NO_OFFICIAL_LGD_MATCH_FOUND'
        });
        return;
      }
    }

    if (seenMatchedCodes.has(target.village_code)) {
      validationWarnings.push({
        excelRowNumber,
        village_code: target.village_code,
        village_name: target.village_name,
        issue: 'DUPLICATE_VILLAGE_STATISTICS_ROW'
      });
    } else {
      seenMatchedCodes.add(target.village_code);
    }

    if (rowAnomalies.length > 0) {
      validationWarnings.push({
        excelRowNumber,
        village_code: target.village_code,
        village_name: target.village_name,
        issues: rowAnomalies
      });
    }

    matched.push({
      excelRowNumber,
      matchMethod,
      village_code: target.village_code,
      village_name: target.village_name,
      subdistrict_code: target.subdistrict_code,
      subdistrict_name: target.subdistrict_name,
      district_code: target.district_code,
      district_name: target.district_name,
      state_code: target.state_code,
      state_name: target.state_name,
      statistics: stats
    });
  });

  const report = {
    generatedAt: new Date().toISOString(),
    sourceStatsFile: path.basename(statsPath),
    directoryFile: path.basename(directoryPath),
    scopeFilters: { state: args.state || null, district: args.district || null },
    summary: {
      totalInputRows: statsRows.length,
      matchedCount: matched.length,
      ambiguousCount: ambiguous.length,
      unmatchedCount: unmatched.length,
      warningCount: validationWarnings.length
    },
    ambiguous,
    unmatched,
    validationWarnings
  };

  await fs.writeFile(reportPath, JSON.stringify(report, null, 2), 'utf8');
  await fs.writeFile(matchedPath, JSON.stringify({ generatedAt: report.generatedAt, records: matched }, null, 2), 'utf8');

  console.log('\n=== RECONCILIATION SUMMARY ===');
  console.log(report.summary);
  console.log(`Report written to: ${reportPath}`);
  console.log(`Matched output written to: ${matchedPath}`);

  if (ambiguous.length > 0 || unmatched.length > 0) {
    console.log('\nAction needed: Review ambiguous/unmatched records in village_reconciliation_report.json');
    console.log('Add verified mappings to data/manual_village_overrides.json and re-run.');
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
