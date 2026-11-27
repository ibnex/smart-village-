import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import XLSX from 'xlsx';
import { LocationDirectoryService, locationDirectoryService } from '../services/locationDirectory.service.js';
import { VillageStatsService } from '../services/villageStats.service.js';
import { StatisticCorrection } from '../models/StatisticCorrection.js';
import * as authController from '../controllers/auth.controller.js';

test('Sharded SheetJS location index serves all 35 states/UTs and 677,707 official LGD villages quickly', async () => {
  const startMs = Date.now();
  const status = await locationDirectoryService.getStatus();
  const loadMs = Date.now() - startMs;

  assert.equal(status.mode, 'sharded_index');
  assert.equal(status.counts.states, 35);
  assert.equal(status.counts.districts, 787);
  assert.equal(status.counts.subdistricts, 7102);
  assert.equal(status.counts.villages, 677707);
  assert.ok(loadMs < 2000, `Expected fast startup (<2000ms), got ${loadMs}ms`);

  const states = await locationDirectoryService.getStates();
  const karnataka = states.find((s) => s.code === '29');
  assert.ok(karnataka && karnataka.name === 'Karnataka');

  const districts = await locationDirectoryService.getDistricts('29');
  assert.ok(districts.length >= 30, 'Karnataka should have >= 30 districts');

  const subdistricts = await locationDirectoryService.getSubdistricts(districts[0].code);
  assert.ok(subdistricts.length > 0);

  const villages = await locationDirectoryService.getVillages(subdistricts[0].code);
  assert.ok(villages.length > 0);

  const resolved = await locationDirectoryService.getVillageByCode(villages[0].code);
  assert.equal(resolved.village_code, villages[0].code);
  assert.equal(resolved.state_code, '29');
  assert.equal(resolved.state_name, 'Karnataka');

  const missing = await locationDirectoryService.getVillageByCode('999999999');
  assert.equal(missing, null);
});

test('LocationDirectoryService falls back cleanly to direct SheetJS workbook reading when index dir is absent', async () => {
  const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'sv-sheetjs-fallback-'));
  try {
    const wbPath = path.join(tmpDir, 'mini.xlsx');
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(
      wb,
      XLSX.utils.json_to_sheet([
        {
          state_code: '29',
          state_name: 'Karnataka',
          district_code: '542',
          district_name: 'Mandya',
          subdistrict_code: '5580',
          subdistrict_name: 'Maddur',
          village_code: '614203',
          village_name: 'Shivapura'
        }
      ]),
      'Villages'
    );
    XLSX.writeFile(wb, wbPath);

    const svc = new LocationDirectoryService({
      indexDir: path.join(tmpDir, 'no_index_here'),
      workbookPath: wbPath
    });
    const st = await svc.getStatus();
    assert.equal(st.mode, 'direct_sheetjs');
    const v = await svc.getVillageByCode('614203');
    assert.equal(v.village_name, 'Shivapura');
  } finally {
    await fs.rm(tmpDir, { recursive: true, force: true });
  }
});

test('Auth registration rejects non-existent LGD village codes', async () => {
  await assert.rejects(
    () =>
      authController.registerCitizen(
        {
          body: {
            name: 'Fake Village User',
            phone: '9845099999',
            password: 'StrongPassword1',
            villageCode: 'INVALID_999999',
            preferredLanguage: 'en'
          }
        },
        {}
      ),
    (err) => err.statusCode === 400 && err.code === 'INVALID_VILLAGE_CODE'
  );
});

test('VillageStatsService overlays officer corrections while preserving original baseline values and never inventing missing stats', async () => {
  const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'sv-stats-test-'));
  const origFind = StatisticCorrection.find;
  const origCreate = StatisticCorrection.create;
  const correctionStore = [];

  StatisticCorrection.find = (query) => ({
    sort: () => ({
      lean: async () =>
        correctionStore
          .filter((c) => c.villageId === query.villageId)
          .sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt))
    })
  });
  StatisticCorrection.create = async (data) => {
    const doc = {
      _id: `cor-${correctionStore.length + 1}`,
      ...data,
      updatedAt: new Date(Date.now() + correctionStore.length * 1000)
    };
    correctionStore.push(doc);
    return doc;
  };

  try {
    const matchedPath = path.join(tmpDir, 'matched.json');
    await fs.writeFile(
      matchedPath,
      JSON.stringify({
        records: [
          {
            village_code: '614203',
            statistics: {
              totalPopulation: 4000,
              totalHouseholds: 1000,
              malePopulation: 2050,
              femalePopulation: 1950,
              hospitalsCount: 1,
              schoolsCount: 3
            }
          }
        ]
      }),
      'utf8'
    );

    const svc = new VillageStatsService({ matchedStatsPath: matchedPath });

    // 1. Village without baseline data returns nulls honestly (no invented stats)
    const emptyStats = await svc.getEffectiveStatistics('999001');
    assert.equal(emptyStats.hasBaselineData, false);
    assert.equal(emptyStats.fields.totalPopulation.currentValue, null);

    // 2. Village with baseline returns original values before corrections
    const initial = await svc.getEffectiveStatistics('614203');
    assert.equal(initial.hasBaselineData, true);
    assert.equal(initial.fields.schoolsCount.currentValue, 3);
    assert.equal(initial.fields.schoolsCount.originalValue, 3);
    assert.equal(initial.fields.schoolsCount.isCorrected, false);

    // 3. First correction overlays new value while keeping originalValue = 3
    const first = await svc.recordCorrection({
      villageId: '614203',
      fieldName: 'schoolsCount',
      correctedValue: 4,
      correctionReason: 'New primary school opened in East Ward.',
      officer: { id: 'off-1', name: 'Ramesh Gowda' }
    });
    assert.equal(first.statistics.fields.schoolsCount.currentValue, 4);
    assert.equal(first.statistics.fields.schoolsCount.originalValue, 3);
    assert.equal(first.statistics.fields.schoolsCount.isCorrected, true);

    // 4. Second correction updates currentValue = 5 while STILL preserving originalValue = 3 and previousValue = 4
    const second = await svc.recordCorrection({
      villageId: '614203',
      fieldName: 'schoolsCount',
      correctedValue: 5,
      correctionReason: 'Secondary school upgraded and registered.',
      officer: { id: 'off-1', name: 'Ramesh Gowda' }
    });
    assert.equal(second.correction.originalValue, 3);
    assert.equal(second.correction.previousValue, 4);
    assert.equal(second.statistics.fields.schoolsCount.currentValue, 5);
    assert.equal(second.statistics.fields.schoolsCount.originalValue, 3);

    const history = await svc.getCorrectionHistory('614203');
    assert.equal(history.length, 2);
  } finally {
    StatisticCorrection.find = origFind;
    StatisticCorrection.create = origCreate;
    await fs.rm(tmpDir, { recursive: true, force: true });
  }
});
