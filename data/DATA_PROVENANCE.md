# Data Provenance & Licensing — Location Directory

## 1. Official Primary Source
- **Authoritative Source:** Local Government Directory (LGD), Ministry of Panchayati Raj, Government of India (`https://lgdirectory.gov.in/`)
- **License:** Government Open Data License – India (GODL), which permits copying, publishing, distributing, adapting, and non-commercial/commercial use with source attribution to the Ministry of Panchayati Raj / Local Government Directory, Government of India.
- **Reproducible Open Mirror Used (Avoids CAPTCHA Scraping):**
  - **Catalog & Manifests:** `https://ramseraph.github.io/opendata/lgd/` (`metadata.json`)
  - **Archive Maintainer:** `ramSeraph/opendata` (daily verbatim snapshots of official LGD CSV reports converted to SHA-256 verified Parquet files with full JSON manifests)
  - **Dataset Snapshot Date (`observed_on`):** `2026-11-24`
  - **Download Date:** `2026-11-24`

## 2. Preserved Original Source Files (`data/raw/`)
All original downloaded source files are stored unmodified in `data/raw/` and verified against their official SHA-256 digests:

| Dataset | Local Raw File | Rows | SHA-256 (Verified) | Original LGD Release Member |
| :--- | :--- | ---: | :--- | :--- |
| States / UTs | `data/raw/states.parquet` | 36 | `3a760944dab3b3ff8f22daf8c2e0ee40812bb75e3120daa12d00b9935d3567fa` | `states.24Nov2026.csv` |
| Districts | `data/raw/districts.parquet` | 790 | `8edd1bf95e5bfeec468c23075cc60360cab2b55d955a60e2e330462cfe84b97f` | `districts.24Nov2026.csv` |
| Sub-Districts (Taluks/Tehsils) | `data/raw/subdistricts.parquet` | 7,112 | `c9587ad90557ceccb4d3587f75f13446d2b3de2f9c64c3daeac01717e2e4bf1f` | `subdistricts.24Nov2026.csv` |
| Villages | `data/raw/villages.parquet` | 677,707 | `741461757b111484025a2dcb6393014edafebad6634a49cbd64c6405ae303ea1` | `villages.24Nov2026.csv` |

Corresponding metadata & manifest files are also preserved in `data/raw/`:
- `data/raw/lgd_metadata.json`
- `data/raw/states.manifest.json`
- `data/raw/districts.manifest.json`
- `data/raw/subdistricts.manifest.json`
- `data/raw/villages.manifest.json`

## 3. Generated Standardized Excel Workbook
- **File:** `data/village_location_directory.xlsx` (`55.16 MB`, compressed `.xlsx`)
- **Sheets:** `Villages` (677,707 rows), `States` (35), `Districts` (787), `Subdistricts` (7,102), `Metadata`
- **Columns (`Villages` sheet):** `state_code`, `state_name`, `district_code`, `district_name`, `subdistrict_code`, `subdistrict_name`, `village_code`, `village_name`
- **SheetJS Validation Result:** `PASS` (`0` duplicate village codes, `0` blank cells, `0` parent-child mismatches; full pan-India parse time `35.31s` with `--max-old-space-size=4096`).
- **Expected Urban-Only Exclusions (0 villages in official LGD):**
  - 1 UT: `4 - Chandigarh`
  - 3 Districts: `Chandigarh`, `Kolkata` (West Bengal), `Mumbai` (Maharashtra)
  - 10 Urban Sub-districts: `Chandigarh`, `New Delhi`, `Sadar Bazar`, `Jharia-Cum-Jorapokhar-Cum-Sindri`, `Lavaold`, `Amreli-City`, `Bhavnagar City`, `Vapi City`, `Godharacity`, `Valsad City`
- **Deployment Performance Note:** Because parsing all 677,707 rows directly from a 55.16 MB `.xlsx` requires >2 GB heap, `scripts/build-location-directory.mjs` also supports `--state <code|name>` for single-state workbooks (e.g., Karnataka = 30,775 villages, ~2.5 MB) and Phase 6 will support a SheetJS-built server index cache for sub-second startup on low-RAM hosts like Render.

## 4. Official Village Statistics Baseline — Pan-India (`data/stats_index/` & `data/village_statistics.xlsx`)
- **Authoritative Source:** Census of India 2011 — District Census Handbook (DCHB) Village Directory (`DH_2011_DCHB_Village_Release_<SS>00.xlsx`), Office of the Registrar General & Census Commissioner, India (Ministry of Home Affairs, Government of India, `https://censusindia.gov.in/nada/`)
- **License:** Government Open Data License – India (GODL)
- **Download Dates:** `2026-11-25` (Karnataka initial) & `2026-11-27` (Pan-India expansion across all 34 available State/UT DCHB Village Release workbooks; Sikkim `1100` does not have a DCHB Village Release `.xlsx` on NADA; Chandigarh `04` has `0` rural villages in LGD 2026)
- **Post-2011 Split-State Deterministic Mapping:**
  - Census 2011 `28` (Andhra Pradesh) → LGD `28` (Andhra Pradesh) & `36` (Telangana)
  - Census 2011 `01` (Jammu & Kashmir) → LGD `01` (Jammu & Kashmir) & `37` (Ladakh)
  - Census 2011 `25`/`26` (Daman & Diu / DNH) → LGD `38` (Dadra and Nagar Haveli and Daman and Diu)
- **Deterministic Matching Policy:** Matched strictly 1-to-1 via official 6-digit Census 2011 Village Code (`village_census_2011_code` in LGD `villages.parquet`) + state code equivalence → official 2026 LGD `village_code`, with zero silent duplicate-name guessing.
- **Pan-India Reconciliation Summary (`data/village_reconciliation_report.json`):**
  - **States / UTs Covered:** `34` (out of `35` rural LGD States/UTs; Sikkim has no DCHB Village Release `.xlsx` on NADA)
  - **Matched Villages (Exact 1-to-1):** **`635,733`** (`99.26%` of parsed Census 2011 villages)
  - **Ambiguous Excluded:** `34`
  - **Unmatched Excluded:** `4,712` (villages merged into urban bodies or retired between Census 2011 and LGD 2026)
- **Field Aggregation Definitions:**
  - `totalPopulation`, `totalHouseholds`, `malePopulation`, `femalePopulation`: Direct Census 2011 DCHB village columns (`Total Population of Village`, `Total Households`, `Total Male Population of Village`, `Total Female Population of Village`).
  - `schoolsCount`: Sum of 12 Government & Private Pre-Primary, Primary, Middle, Secondary, Senior Secondary, and Schools for Disabled `(Numbers)` columns (dynamically header-verified per state workbook).
  - `hospitalsCount`: Sum of 11 human healthcare facility `(Numbers)` columns (CHC, PHC, PHSC, Maternity & Child Welfare, TB Clinic, Allopathic/Alternative Hospital, Dispensary, Mobile Health Clinic, Family Welfare Centre, Non-Govt Medical Facilities; excludes veterinary hospitals, doctors/paramedics counts, traditional healers, and medicine shops).
- **Generated Outputs:**
  - **`data/stats_index/` (`18.48 MB` across 64 JSON shards + `meta.json`):** Low-RAM sharded pan-India statistics index read directly by `server/src/services/villageStats.service.js` (`< 10 MB` heap via 16-shard LRU cache).
  - `data/village_statistics.xlsx` (`4.70 MB`, Karnataka Excel export preserved for spreadsheet inspection)
  - `data/raw/DH_2011_DCHB_Village_Release_2900.xlsx` (`55.47 MB`, untouched Karnataka raw sample, SHA-256 `ac2ce0cb45f208e3d582e538340f73850e26c0494ef2e66184c8ea936d506671`)
  - `data/village_reconciliation_report.json` (full per-state coverage & reconciliation audit)

## 5. Separation of Concerns
- **`data/village_location_directory.xlsx`** contains **only** the official administrative location hierarchy (`state_code`, `state_name`, `district_code`, `district_name`, `subdistrict_code`, `subdistrict_name`, `village_code`, `village_name`).
- **`data/village_statistics.xlsx`** remains completely separate and read-only for baseline Census 2011 statistics matched strictly via official LGD `village_code`.
- **Officer Statistic Corrections** are stored exclusively in MongoDB (`statisticCorrections` collection) and never overwrite any Excel file.

## 6. Reproducible Build & Validation Commands
```bash
# 1. Inspect raw official LGD files & parent-child integrity
npm --prefix scripts run inspect-raw

# 2. Rebuild standardized Excel location directory workbook (supports optional --state <code|name>)
npm --prefix scripts run build-directory

# 3. Validate the generated Excel workbook via SheetJS
npm --prefix scripts run validate-directory

# 4. Run reconciliation self-test (isolated OS temp fixtures)
npm --prefix scripts run test-reconciliation

# 5. Import & reconcile official Census 2011 DCHB village statistics (supports additional state .xlsx paths)
npm --prefix scripts run import-census-dchb

# 6. Reconcile any custom user village statistics Excel file against official LGD codes
npm --prefix scripts run reconcile-stats -- --input ../data/village_statistics.xlsx
```
