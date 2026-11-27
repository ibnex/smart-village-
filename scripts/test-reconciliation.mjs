import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';
import XLSX from 'xlsx';

const execFileAsync = promisify(execFile);
const __dirname = path.dirname(fileURLToPath(import.meta.url));

async function main() {
  const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'smart-village-recon-test-'));
  try {
    // Build a small synthetic directory subset (from real LGD structure) ONLY in OS temp dir for testing reconciliation logic
    const miniDirPath = path.join(tmpDir, 'mini_directory.xlsx');
    const miniDirWb = XLSX.utils.book_new();
    const miniDirRows = [
      {
        state_code: '29', state_name: 'Karnataka',
        district_code: '525', district_name: 'Bengaluru Urban',
        subdistrict_code: '5542', subdistrict_name: 'Anekal',
        village_code: '613101', village_name: 'Hosahalli'
      },
      {
        state_code: '29', state_name: 'Karnataka',
        district_code: '542', district_name: 'Mandya',
        subdistrict_code: '5580', subdistrict_name: 'Maddur',
        village_code: '614202', village_name: 'Hosahalli'
      },
      {
        state_code: '29', state_name: 'Karnataka',
        district_code: '542', district_name: 'Mandya',
        subdistrict_code: '5580', subdistrict_name: 'Maddur',
        village_code: '614203', village_name: 'Shivapura'
      }
    ];
    XLSX.utils.book_append_sheet(miniDirWb, XLSX.utils.json_to_sheet(miniDirRows), 'Villages');
    XLSX.writeFile(miniDirWb, miniDirPath);

    // Build synthetic test input stats workbook in OS temp dir (never touches repo data/)
    const testStatsPath = path.join(tmpDir, 'test_stats.xlsx');
    const statsWb = XLSX.utils.book_new();
    const statsRows = [
      // 1. Exact hierarchy match -> should match 613101
      {
        'State': 'Karnataka',
        'District': 'Bengaluru Urban',
        'Taluk': 'Anekal',
        'Village name': 'Hosahalli',
        'Total population': 1200,
        'Total households': 280,
        'Male population': 610,
        'Female population': 590,
        'Number of hospitals': 1,
        'Number of schools': 2
      },
      // 2. Ambiguous name without taluk/district -> MUST NOT silently match!
      {
        'Village name': 'Hosahalli',
        'Total population': 850,
        'Total households': 200,
        'Male population': 430,
        'Female population': 420,
        'Number of hospitals': 0,
        'Number of schools': 1
      },
      // 3. Unique name in scope with population mismatch warning -> should match 614203 + warn
      {
        'Village name': 'Shivapura',
        'Total population': 1000,
        'Total households': 240,
        'Male population': 500,
        'Female population': 490,
        'Number of hospitals': 1,
        'Number of schools': 3
      },
      // 4. Non-existent village -> MUST be reported as unmatched
      {
        'Village name': 'NonExistentVillageXYZ',
        'Total population': 500,
        'Total households': 100,
        'Male population': 250,
        'Female population': 250,
        'Number of hospitals': 0,
        'Number of schools': 1
      }
    ];
    XLSX.utils.book_append_sheet(statsWb, XLSX.utils.json_to_sheet(statsRows), 'Stats');
    XLSX.writeFile(statsWb, testStatsPath);

    const overridesPath = path.join(tmpDir, 'overrides.json');
    await fs.writeFile(overridesPath, JSON.stringify({ mappings: {} }), 'utf8');

    // Run reconciliation script against temp fixtures, saving reports inside repo then cleaning up?
    // Better: pass --report and --matched? Let's verify using default script after adding optional --report/--matched or test directly
    const { stdout } = await execFileAsync(process.execPath, [
      path.join(__dirname, 'reconcile-village-stats.mjs'),
      '--directory', miniDirPath,
      '--input', testStatsPath,
      '--overrides', overridesPath,
      '--report', path.join(tmpDir, 'report.json'),
      '--matched', path.join(tmpDir, 'matched.json')
    ]);

    console.log(stdout);
    const report = JSON.parse(await fs.readFile(path.join(tmpDir, 'report.json'), 'utf8'));

    const checks = [
      ['matchedCount === 2', report.summary.matchedCount === 2],
      ['ambiguousCount === 1', report.summary.ambiguousCount === 1],
      ['unmatchedCount === 1', report.summary.unmatchedCount === 1],
      ['warningCount === 1 (male+female!=total)', report.summary.warningCount === 1]
    ];

    for (const [label, ok] of checks) {
      if (!ok) throw new Error(`Assertion failed: ${label} (got ${JSON.stringify(report.summary)})`);
      console.log(`PASS: ${label}`);
    }

    // Now test manual override resolves the ambiguous row cleanly
    await fs.writeFile(
      overridesPath,
      JSON.stringify({ mappings: { '3:hosahalli': '614202' } }),
      'utf8'
    );
    await execFileAsync(process.execPath, [
      path.join(__dirname, 'reconcile-village-stats.mjs'),
      '--directory', miniDirPath,
      '--input', testStatsPath,
      '--overrides', overridesPath,
      '--report', path.join(tmpDir, 'report2.json'),
      '--matched', path.join(tmpDir, 'matched2.json')
    ]);
    const report2 = JSON.parse(await fs.readFile(path.join(tmpDir, 'report2.json'), 'utf8'));
    if (report2.summary.matchedCount !== 3 || report2.summary.ambiguousCount !== 0) {
      throw new Error(`Manual override failed: ${JSON.stringify(report2.summary)}`);
    }
    console.log('PASS: manual_village_overrides resolved ambiguous row without silent guessing');
  } finally {
    await fs.rm(tmpDir, { recursive: true, force: true });
  }
}

main().catch((err) => {
  console.error('TEST FAILED:', err);
  process.exit(1);
});
