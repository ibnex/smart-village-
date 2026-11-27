import { execFileSync } from 'node:child_process';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parquetReadObjects } from 'hyparquet';
import { compressors } from 'hyparquet-compressors';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.resolve(__dirname, '../data');
const RAW_DIR = path.join(DATA_DIR, 'raw');
const STATS_INDEX_DIR = path.join(DATA_DIR, 'stats_index');
const PYTHON_EXTRACTOR = path.join(__dirname, 'extract-dchb-dynamic.py');
const SHARD_COUNT = 64;

// Post-2011 administrative reorganizations mapped strictly for Census 2011 -> LGD 2026 reconciliation
const STATE_EQUIVALENCE = {
  '1': new Set(['1', '37']), // J&K -> J&K + Ladakh
  '25': new Set(['25', '26', '38']), // Daman & Diu -> DNHDD
  '26': new Set(['25', '26', '38']), // Dadra & Nagar Haveli -> DNHDD
  '28': new Set(['28', '36']) // Andhra Pradesh -> Andhra Pradesh + Telangana
};

function normalizeCode(val) {
  const s = String(val ?? '').trim();
  if (!s || s === '0') return '';
  return s.replace(/^0+/, '') || '0';
}

function computeShardId(villageCode) {
  let hash = 0;
  const s = String(villageCode || '').trim();
  for (let i = 0; i < s.length; i++) {
    hash = (hash * 31 + s.charCodeAt(i)) >>> 0;
  }
  return String(hash % SHARD_COUNT).padStart(2, '0');
}

function stateMatches(censusState, lgdState) {
  if (!censusState) return true;
  if (censusState === lgdState) return true;
  const eq = STATE_EQUIVALENCE[censusState];
  return eq ? eq.has(lgdState) : false;
}

async function readLgdVillages() {
  const buf = await fs.readFile(path.join(RAW_DIR, 'villages.parquet'));
  const ab = buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
  return parquetReadObjects({ file: ab, compressors });
}

async function main() {
  const startMs = Date.now();
  const inputDir = process.argv[2];
  if (!inputDir) {
    console.error('Usage: node build-all-india-stats-index.mjs <dir-with-state-dchb-xlsx-files>');
    process.exit(1);
  }

  console.log('Loading all 677,707 official LGD villages for pan-India Census 2011 reconciliation...');
  const lgdVillages = await readLgdVillages();

  const lgdByCensus2011 = new Map();
  const lgdTotalByState = new Map();
  for (const v of lgdVillages) {
    const sc = normalizeCode(v.state_code);
    const sName = String(v.state_name).trim();
    const stateKey = `${sc}:${sName}`;
    lgdTotalByState.set(stateKey, (lgdTotalByState.get(stateKey) || 0) + 1);

    const c11 = normalizeCode(v.village_census_2011_code);
    if (!c11) continue;
    if (!lgdByCensus2011.has(c11)) lgdByCensus2011.set(c11, []);
    lgdByCensus2011.get(c11).push({
      state_code: sc,
      state_name: sName,
      village_code: String(v.village_code).trim()
    });
  }

  const files = (await fs.readdir(inputDir))
    .filter((f) => f.toLowerCase().endsWith('.xlsx') && f.toLowerCase().includes('dchb_village_release'))
    .sort();

  console.log(`Found ${files.length} official Census 2011 DCHB Village Release files to process.`);

  const shards = Array.from({ length: SHARD_COUNT }, () => ({}));
  const seenLgdCodes = new Set();
  const matchedByLgdState = new Map();
  const perFileSummary = [];

  let totalRaw = 0;
  let totalMatched = 0;
  let totalAmbiguous = 0;
  let totalUnmatched = 0;

  for (const file of files) {
    const fullPath = path.join(inputDir, file);
    const t0 = Date.now();
    let stdout = '';
    try {
      stdout = execFileSync('python', [PYTHON_EXTRACTOR, fullPath], {
        encoding: 'utf8',
        maxBuffer: 256 * 1024 * 1024
      });
    } catch (err) {
      console.error(`  SKIP ${file}: extraction error: ${err.message}`);
      perFileSummary.push({ file, status: 'error', error: err.message });
      continue;
    }

    const lines = stdout.split(/\r?\n/).filter(Boolean);
    let fileMatched = 0;
    let fileAmbiguous = 0;
    let fileUnmatched = 0;

    for (const line of lines) {
      const [rawState, rawCensus, pop, hh, male, female, hospitals, schools] = JSON.parse(line);
      const censusState = normalizeCode(rawState);
      const censusCode = normalizeCode(rawCensus);
      if (!censusCode) continue;

      const candidates = (lgdByCensus2011.get(censusCode) || []).filter((c) =>
        stateMatches(censusState, c.state_code)
      );

      if (candidates.length === 1) {
        const lgd = candidates[0];
        if (seenLgdCodes.has(lgd.village_code)) continue;
        seenLgdCodes.add(lgd.village_code);

        const shardNum = Number(computeShardId(lgd.village_code));
        shards[shardNum][lgd.village_code] = [pop, hh, male, female, hospitals, schools];
        fileMatched++;
        const stKey = `${lgd.state_code}:${lgd.state_name}`;
        matchedByLgdState.set(stKey, (matchedByLgdState.get(stKey) || 0) + 1);
      } else if (candidates.length > 1) {
        fileAmbiguous++;
      } else {
        fileUnmatched++;
      }
    }

    totalRaw += lines.length;
    totalMatched += fileMatched;
    totalAmbiguous += fileAmbiguous;
    totalUnmatched += fileUnmatched;
    const secs = Number(((Date.now() - t0) / 1000).toFixed(1));
    console.log(
      `  [${file}] raw=${lines.length} matched=${fileMatched} ambig=${fileAmbiguous} unmatch=${fileUnmatched} (${secs}s)`
    );
    perFileSummary.push({
      file,
      rawRows: lines.length,
      matched: fileMatched,
      ambiguous: fileAmbiguous,
      unmatched: fileUnmatched,
      seconds: secs
    });
  }

  // Write 64-shard pan-India stats index
  await fs.mkdir(STATS_INDEX_DIR, { recursive: true });
  let totalIndexBytes = 0;
  for (let i = 0; i < SHARD_COUNT; i++) {
    const id = String(i).padStart(2, '0');
    const outPath = path.join(STATS_INDEX_DIR, `shard_${id}.json`);
    const payload = JSON.stringify(shards[i]);
    await fs.writeFile(outPath, payload, 'utf8');
    totalIndexBytes += Buffer.byteLength(payload, 'utf8');
  }

  const stateCoverage = Array.from(lgdTotalByState.entries())
    .map(([key, lgdCount]) => {
      const [code, ...nameParts] = key.split(':');
      const matched = matchedByLgdState.get(key) || 0;
      return {
        state_code: code,
        state_name: nameParts.join(':'),
        lgdVillages: lgdCount,
        matchedCensus2011Villages: matched,
        coveragePercent: lgdCount > 0 ? Number(((matched / lgdCount) * 100).toFixed(1)) : 0
      };
    })
    .sort((a, b) => Number(a.state_code) - Number(b.state_code));

  const statesWithStats = stateCoverage.filter((s) => s.matchedCensus2011Villages > 0).length;

  const meta = {
    generatedAt: new Date().toISOString(),
    source: 'Census of India 2011 — District Census Handbook (DCHB) Village Directory (censusindia.gov.in, GODL)',
    matchingPolicy: 'Strict 1-to-1 official Census 2011 Village Code -> Official LGD village_code (zero silent name guessing)',
    tupleOrder: ['totalPopulation', 'totalHouseholds', 'malePopulation', 'femalePopulation', 'hospitalsCount', 'schoolsCount'],
    shardCount: SHARD_COUNT,
    statesCovered: statesWithStats,
    totalMatchedVillages: totalMatched,
    totalAmbiguousExcluded: totalAmbiguous,
    totalUnmatchedExcluded: totalUnmatched,
    indexSizeMB: Number((totalIndexBytes / 1048576).toFixed(2)),
    stateCoverage
  };

  await fs.writeFile(path.join(STATS_INDEX_DIR, 'meta.json'), JSON.stringify(meta, null, 2), 'utf8');

  // Update transparent reconciliation report
  await fs.writeFile(
    path.join(DATA_DIR, 'village_reconciliation_report.json'),
    JSON.stringify(
      {
        generatedAt: meta.generatedAt,
        source: meta.source,
        summary: {
          filesProcessed: perFileSummary.length,
          statesCovered: statesWithStats,
          rawCensusRows: totalRaw,
          matchedCount: totalMatched,
          ambiguousCount: totalAmbiguous,
          unmatchedCount: totalUnmatched,
          statsIndexSizeMB: meta.indexSizeMB
        },
        stateCoverage,
        perFileSummary
      },
      null,
      2
    ),
    'utf8'
  );

  const elapsed = Number(((Date.now() - startMs) / 1000).toFixed(1));
  console.log('\n=== PAN-INDIA CENSUS 2011 VILLAGE STATISTICS INDEX BUILT ===');
  console.log({
    statesCovered: statesWithStats,
    totalMatchedVillages: totalMatched,
    totalAmbiguousExcluded: totalAmbiguous,
    totalUnmatchedExcluded: totalUnmatched,
    statsIndexSizeMB: meta.indexSizeMB,
    elapsedSeconds: elapsed
  });
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
