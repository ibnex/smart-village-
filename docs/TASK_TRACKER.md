# Task Tracker — Smart Village Informatics & Development Dashboard

## Phase Overview

| Phase | Name | Status | Verification Gate |
| :--- | :--- | :--- | :--- |
| **Phase 1** | Repository Inspection & Planning | **Done** | Repo audited, 7 docs created, architecture & open decisions documented |
| **Phase 2** | Location & Excel Data | **Done** | Official LGD dataset (2026-11-24) sourced & SHA-256 verified, `data/village_location_directory.xlsx` (677,707 villages) built & SheetJS-validated, and official Census 2011 DCHB Karnataka baseline (`data/village_statistics.xlsx`, 29,123 matched villages) imported & reconciled |
| **Phase 3** | Project Foundation | **Done** | `client/` (Vite+React+Tailwind+Router+i18n) built cleanly; `server/` (Express+Mongoose+Helmet+CORS+Health API) verified `200 OK`; Git & `.gitignore` & `.env.example` configured |
| **Phase 4** | Design System & Frontend UI | **Done** | Complete civic design system + all Public, Citizen, Officer, and Super Admin screens built with mobile-first layouts & verified via production Vite build |
| **Phase 5** | Database & Authentication | **Done** | All 5 Mongoose models + partial unique approved-officer-per-village index, bcrypt, JWT + HttpOnly refresh rotation, RBAC & approval middleware, Super Admin seed script & approval APIs verified |
| **Phase 6** | Village Data Integration | **Done** | SheetJS 64-shard index (677,707 villages, ~92ms load), public `/locations/*` APIs, LGD village code validation in auth, `/village/*` overview/stats + non-destructive MongoDB correction overlay verified |
| **Phase 7** | Development Projects | **Done** | Officer project CRUD, 0–100 progress & status history updates, citizen read-only views, and strict village-level isolation verified (deletion withheld pending Q3) |
| **Phase 8** | Complaint Management | **Done** | 15 categories + `Other`, anonymized public feed, strict private isolation, magic-byte upload & signed Cloudinary private photos, 5-state updates, mandatory-reason soft-delete verified |
| **Phase 9** | Notifications & Socket.IO | **Done** | Persistent MongoDB notifications API, authenticated Socket.IO user-scoped rooms, and targeted delivery hooks verified |
| **Phase 10** | Multilingual Support | **Done** | Complete English (`en`), Hindi (`hi`), and Kannada (`kn`) locale dictionaries (`100%` key parity), dynamic enum/notification translation, multi-script typography & client build verified |
| **Phase 11** | Full Integration & Testing | **Done** | Removed `previewStore.jsx` completely; wired all Public, Citizen, Officer, and Super Admin screens to live Axios + JWT refresh + TanStack Query + Socket.IO APIs; verified backend tests (`19/19`), i18n (`174/174`), and production Vite build |
| **Phase 12** | Deployment Preparation | **Done** | Vercel (`client/vercel.json`), Render (`render.yaml`), Vite vendor code-splitting, `docs/DEPLOYMENT_GUIDE.md`, secret-leak audit, and live MongoDB Atlas smoke test configured & verified |

---

## Phase 1 Checklist
- [x] Inspect workspace directory (`d:\Design project` confirmed empty, no prior code to overwrite)
- [x] Verify local toolchain (Node `v22.12.0`, npm `10.9.0`, Git `2.49.0`, Python `3.14.1`)
- [x] Create `docs/PROJECT_CONTEXT.md`
- [x] Create `docs/REQUIREMENTS.md`
- [x] Create `docs/ARCHITECTURE.md`
- [x] Create `docs/DATABASE_DESIGN.md`
- [x] Create `docs/API_DESIGN.md`
- [x] Create `docs/UI_DESIGN_GUIDELINES.md`
- [x] Create `docs/TASK_TRACKER.md`
- [x] User proceeded to Phase 2

## Phase 2 Checklist
- [x] Source official Indian LGD datasets (`states`, `districts`, `subdistricts`, `villages`, observed `2026-11-24`, GODL license) without bypassing CAPTCHAs or inventing records
- [x] Preserve original untouched source files + JSON manifests in `data/raw/` and verify SHA-256 checksums (`4/4` matched)
- [x] Document source provenance, URLs, download date, version, and license in `data/DATA_PROVENANCE.md`
- [x] Build clean standardized Excel workbook `data/village_location_directory.xlsx` (`677,707` villages, `35` states/UTs, `787` districts, `7,102` sub-districts, `0` anomalies)
- [x] Validate workbook via SheetJS (`validate-location-directory.mjs` -> `PASS`)
- [x] Build & test safe village statistics reconciliation pipeline (`reconcile-village-stats.mjs` + `manual_village_overrides.json` + `test-reconciliation.mjs` -> `5/5 PASS`)
- [x] Import & reconcile official Census 2011 DCHB Karnataka village statistics (`data/village_statistics.xlsx` + `data/village_statistics_matched.json`, `29,123` exact matches, `0` ambiguous, `217` unmatched logged in `data/village_reconciliation_report.json`)

## Phase 3 Checklist
- [x] Initialize Git repository with strict secret-protection `.gitignore`
- [x] Create placeholder-only `server/.env.example` and `client/.env.example`
- [x] Scaffold Express backend (`server/`) with Helmet, CORS, rate-limiting, Zod env validation, Mongoose connection manager, Socket.IO bootstrap, centralized error handler, and `GET /api/v1/health`
- [x] Scaffold React + Vite + Tailwind + Router + TanStack Query + Axios + i18next frontend (`client/`) with civic palette & multi-script fonts (`en`/`hi`/`kn`)
- [x] Verify backend `/api/v1/health` (`200 OK`, Helmet headers, LGD workbook detected) and `404` envelope
- [x] Verify frontend production build (`npm run build`) and zero secret leaks in tracked files

## Phase 4 Checklist
- [x] Build reusable civic UI kit (`Button`, `Input`/`Textarea`/`Select`, `Card`, `StatusBadge`/`VisibilityBadge`, `Modal`/`LogoutConfirmModal`, `PageHeader`/`EmptyState`/`ErrorState`/`SkeletonCard`, `LanguageSwitcher`, `LocationCascader`, `StatusTimeline`)
- [x] Build role-authentic responsive layouts (`PublicLayout`, `CitizenLayout` with mobile bottom nav + More sheet, `OfficerLayout` with mobile slide-over drawer + desktop 256px sidebar, `AdminLayout` minimal verification desk)
- [x] Build all Public screens (`Landing`, `RoleSelection` without Super Admin, `CitizenRegister`, `OfficerRegister`, `Login`, hidden `/admin/login`, `OfficerStatusPage` pending/rejected/reapply)
- [x] Build all Citizen screens (`Dashboard`, `VillageOverview`, `Statistics` with Recharts, `Facilities`, anonymized `AllVillageComplaints`, `RaiseComplaint` with 15 categories + `Other` + Public/Private + photo preview, `MyComplaints` with All/Public/Private filter, `ComplaintDetail` + timeline, `Projects`, `ProjectDetail`, `Notifications`, `LanguagePreferences`)
- [x] Build all Village Officer screens (`Dashboard` with status breakdown chart, `VillageOverview`, `ManageComplaints` mobile cards + desktop table, `ComplaintDetail` with 5-state update + mandatory-reason soft-delete modal, `ManageProjects`, `Create/Edit Project`, `ProjectDetail` + progress slider/history, `VillageStatistics` + Correct modal, `CorrectionHistory`, `Notifications`, `LanguagePreferences`)
- [x] Build Super Admin Officer Verification Queue (`Pending`/`Approved`/`Rejected` tabs, details modal, 1-officer-per-village conflict block, approve/reject confirmation modals)
- [x] Isolate temporary UI preview state cleanly in `client/src/lib/previewStore.jsx` (to be replaced with live APIs in Phases 5–11)
- [x] Verify production Vite build (`npm run build` -> `PASS`)

## Phase 5 Checklist
- [x] Implement all 5 Mongoose schemas & indexes (`User`, `Complaint`, `Project`, `Notification`, `StatisticCorrection`) with concurrency-safe partial unique index `unique_approved_officer_per_village`
- [x] Implement phone normalization, canonical enums, bcrypt (12 rounds), JWT access + HttpOnly refresh token rotation & logout revocation
- [x] Implement backend RBAC & village-scope middleware (`requireAuth`, `requireRole`, `requireApprovedOfficer`, `requireVillageScopedUser`) deriving identity from MongoDB
- [x] Implement Auth REST routes (`/register/citizen`, `/register/officer`, `/officer/reapply`, `/login`, `/refresh`, `/logout`, `/me`, `/me/language`)
- [x] Implement Super Admin Officer Approval routes (`/admin/officer-requests`, `/:id`, `/:id/approve`, `/:id/reject`) strictly scoped to Super Admin
- [x] Create protected env-driven Super Admin seed script (`server/src/scripts/seedSuperAdmin.js`) with zero hardcoded secrets
- [x] Run automated Phase 5 security & auth test suite (`npm run test:phase5`)

## Phase 6 Checklist
- [x] Build SheetJS 64-shard location index (`scripts/build-location-index.mjs` -> `data/location_index/`) across all 35 states/UTs, 787 districts, 7,102 sub-districts, and 677,707 official LGD villages
- [x] Implement `LocationDirectoryService` with fast LRU-cached shard reads + direct SheetJS `.xlsx` fallback
- [x] Implement public cascading location REST APIs (`/api/v1/locations/states`, `/districts`, `/subdistricts`, `/villages`, `/villages/:villageCode`)
- [x] Enforce official LGD village code validation on citizen registration, officer registration, and officer re-application, plus enrich auth/admin responses with resolved village metadata
- [x] Implement `VillageStatsService` and `/api/v1/village/*` APIs (`overview`, `statistics`, officer `statistics/corrections` GET & POST) preserving original Excel baseline values and never inventing missing stats
- [x] Verify Phase 6 (`4/4 PASS`) and Phase 5 (`7/7 PASS`) test suites

## Phase 7 Checklist
- [x] Implement Zod project validators (`createProjectSchema`, `updateProjectSchema`, `updateProjectProgressSchema`, `listProjectsQuerySchema`)
- [x] Implement `/api/v1/projects` REST endpoints (`GET /`, `GET /:id`, `POST /`, `PATCH /:id`, `PATCH /:id/progress`) strictly scoped to `req.user.villageId`
- [x] Enforce Officer-only writes, Citizen read-only access, Super Admin denial, and cross-village isolation (withholding destructive deletion pending Decision Q3)
- [x] Run Phase 7 automated test suite (`npm run test:phase7`)

## Phase 8 Checklist
- [x] Implement Multer memory upload middleware with 5 MB limit, MIME filtering, and JPEG/PNG/WebP magic-byte verification
- [x] Implement Cloudinary media service separating public uploads from `authenticated` private photos with short-lived signed URL generation
- [x] Implement `/api/v1/complaints` REST endpoints (`POST /`, `GET /public`, `GET /mine`, `GET /manage`, `GET /:id`, `GET /:id/photo-url`, `PATCH /:id/status`, `DELETE /:id`)
- [x] Enforce strict complainant PII stripping on public feeds, private complaint isolation, citizen immutability (no edit/delete), 5-state updates, and mandatory-reason soft deletion
- [x] Run Phase 8 automated test suite (`npm run test:phase8`)

## Phase 9 Checklist
- [x] Implement persistent MongoDB notification service & targeted complaint dispatcher (`COMPLAINT_CREATED` -> officer only; `COMPLAINT_STATUS_UPDATED` & `COMPLAINT_DELETED` with reason -> submitting citizen only)
- [x] Implement authenticated Socket.IO handshake middleware (`socketAuth.js`) and strict user-only room assignment (`user:<userId>`)
- [x] Implement `/api/v1/notifications` REST endpoints (`GET /`, `GET /unread-count`, `PATCH /:id/read`, `PATCH /read-all`) enforcing recipient ownership
- [x] Wire notification dispatcher into `app.js` and Socket.IO initialization into `server.js`
- [x] Run full backend automated test suite (`npm test`) across Phases 5–9

## Phase 10 Checklist
- [x] Author complete English (`en.json`), Hindi (`hi.json`), and Kannada (`kn.json`) locale dictionaries covering navigation, public/auth pages, all 15 complaint categories, 5 complaint statuses, 5 project statuses, 8 project categories, 6 stat fields, officer statuses, notifications, and validation messages
- [x] Configure `i18next` with dynamic `<html lang="en|hi|kn">` script switching (`Noto Sans Devanagari`, `Noto Sans Kannada`) and localStorage persistence
- [x] Wire live i18n translation into layouts, status/visibility badges, enum label formatters, logout modal, public onboarding, complaint forms, and notification templates
- [x] Verify 100% key parity across `en`, `hi`, `kn` (`npm run verify:i18n`) and production frontend build (`npm run build`)

## Phase 11 Checklist
- [x] Implement production Axios client (`client/src/lib/api.js`) with in-memory JWT access token & single-flight HttpOnly refresh cookie interceptor
- [x] Implement live `AuthProvider` (`AuthContext.jsx`) and real-time `SocketBridge` (`SocketContext.jsx`) with TanStack Query cache invalidation
- [x] Connect `LocationCascader` to live `/api/v1/locations/*` APIs serving all 677,707 official LGD villages with optional village search
- [x] Wire every Public, Citizen, Village Officer, Notifications, and Super Admin page to live backend endpoints (honest empty states when village baseline statistics are not imported yet)
- [x] Remove temporary `client/src/lib/previewStore.jsx` completely (`0` references remaining)
- [x] Verify backend automated suite (`19/19 PASS`), multilingual key parity (`174/174`), and production frontend build (`PASS`)

## Phase 12 Checklist
- [x] Add Vercel SPA rewrite & security headers config (`client/vercel.json`)
- [x] Add Render Web Service blueprint (`render.yaml`) with `/api/v1/health` and placeholder-only env keys
- [x] Add Vite vendor manualChunks code-splitting (`client/vite.config.js`)
- [x] Author production runbook (`docs/DEPLOYMENT_GUIDE.md`) covering MongoDB Atlas, Cloudinary, Render, Vercel, CORS/cookies, and Socket.IO
- [x] Configure local gitignored `server/.env` & `client/.env` (verified via `git check-ignore`) and run live MongoDB Atlas end-to-end smoke test (`npm run test:live`)
- [x] Audit frontend production bundle & repository for zero secret leaks

---

## Pending Decisions & Blockers
1. **Missing Existing Excel File:** Need the user's existing village statistics Excel file (and confirmation of which state/district it covers) for Phase 2 reconciliation.
2. **Q1:** Behavior when a citizen submits a complaint for a village that has no approved Village Officer yet.
3. **Q2:** Password recovery mechanism without OTP in v1.
4. **Q3:** Whether Village Officers may delete projects (or only mark them `Cancelled`).
5. **Q4:** Exact subset of Excel statistics fields officers are allowed to correct.
6. **Q5:** Which additional village records (if any) officers should be able to add manually.
