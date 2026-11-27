# System Architecture — Smart Village Informatics & Development Dashboard

## 1. High-Level System Architecture

```mermaid
flowchart LR
    subgraph Client["Frontend (React + Vite + Tailwind + i18next)"]
        UI["Mobile-First Civic UI"]
        TQ["TanStack Query + Axios"]
        SC["Socket.IO Client"]
    end

    subgraph Server["Backend (Node.js + Express)"]
        MW["Helmet, CORS, Rate Limit, Auth & RBAC Middleware"]
        REST["REST API Controllers + Zod Validation"]
        SIO["Authenticated Socket.IO Server"]
        XLS["Excel Data Service (SheetJS In-Memory Index)"]
        MED["Media Service (Multer + Cloudinary)"]
    end

    subgraph Storage["Data & Media Stores"]
        MDB["MongoDB Atlas (Mongoose)"]
        EXCEL["Excel Workbooks (data/*.xlsx)"]
        CLD["Cloudinary (Public + Authenticated Assets)"]
    end

    UI --> TQ --> MW --> REST
    UI --> SC <--> SIO
    REST --> MDB
    REST --> XLS --> EXCEL
    REST --> MED --> CLD
    REST --> SIO
    SIO --> MDB
```

## 2. Proposed Monorepo Folder Structure

```text
d:\Design project\
├── .gitignore
├── README.md
├── docs/
│   ├── PROJECT_CONTEXT.md
│   ├── REQUIREMENTS.md
│   ├── ARCHITECTURE.md
│   ├── DATABASE_DESIGN.md
│   ├── API_DESIGN.md
│   ├── UI_DESIGN_GUIDELINES.md
│   └── TASK_TRACKER.md
├── data/
│   ├── raw/                             # Untouched original downloaded LGD & stats source files
│   ├── village_location_directory.xlsx  # Clean standardized LGD location hierarchy
│   ├── village_statistics.xlsx          # Original imported village statistics (read-only)
│   ├── village_reconciliation.json      # Verified manual/automated mappings & unmatched report
│   └── DATA_PROVENANCE.md               # Source URLs, download dates, license & dataset version
├── client/
│   ├── index.html
│   ├── package.json
│   ├── vite.config.js
│   ├── tailwind.config.js
│   ├── .env.example                     # VITE_API_BASE_URL, VITE_SOCKET_URL only
│   └── src/
│       ├── main.jsx
│       ├── App.jsx
│       ├── app/                         # QueryClient, AuthProvider, SocketProvider, Router
│       ├── assets/
│       ├── components/
│       │   ├── ui/                      # Button, Input, Select, Card, Modal, Badge, EmptyState, Skeleton
│       │   ├── layout/                  # PublicLayout, CitizenLayout, OfficerLayout, AdminLayout
│       │   ├── navigation/              # MobileBottomNav, OfficerDrawer, Sidebar, LanguageSwitcher
│       │   └── domain/                  # LocationSelector, StatusTimeline, ComplaintCard, StatCard
│       ├── features/
│       │   ├── public/                  # Landing, RoleSelect, Login, CitizenRegister, OfficerRegister, PendingStatus
│       │   ├── citizen/                 # Dashboard, VillageOverview, Stats, Facilities, Complaints, Projects
│       │   ├── officer/                 # Dashboard, ManageComplaints, ManageProjects, StatsCorrections
│       │   ├── admin/                   # OfficerRequestsQueue, RequestDetailModal
│       │   └── notifications/           # NotificationDrawer/Page, NotificationItem
│       ├── hooks/
│       ├── i18n/
│       │   ├── index.js
│       │   └── locales/                 # en.json, hi.json, kn.json
│       ├── lib/                         # axios instance, formatters, constants, zod schemas
│       └── styles/                      # design tokens & typography imports
└── server/
    ├── package.json
    ├── .env.example                     # Placeholder-only environment template
    └── src/
        ├── server.js                    # HTTP + Socket.IO bootstrap
        ├── app.js                       # Express middleware & route wiring
        ├── config/                      # env validation, db.js, cloudinary.js, cors.js
        ├── middleware/                  # auth.js, rbac.js, validate.js, upload.js, errorHandler.js, rateLimiter.js
        ├── models/                      # User.js, Complaint.js, Project.js, Notification.js, StatisticCorrection.js
        ├── routes/                      # health, locations, auth, village, complaints, projects, notifications, admin
        ├── controllers/                 # Thin HTTP handlers delegating to services
        ├── services/                    # excelLocationService, villageStatsService, complaintService, projectService, notificationService, mediaService
        ├── sockets/                     # socketAuth.js, notificationSocket.js
        ├── validators/                  # Zod schemas per module
        ├── utils/                       # phoneNormalizer, apiResponse, AppError, enums
        ├── scripts/                     # seedSuperAdmin.js, buildLocationWorkbook.js, reconcileVillageStats.js
        └── tests/                       # Automated API & security integration tests
```

## 3. Security & Authorization Architecture

### 3.1 Authentication Flow
- **Passwords:** Hashed with `bcrypt` (cost factor `12`). Plaintext never logged or stored.
- **Tokens:**
  - Short-lived **JWT Access Token** (`15m`) sent in `Authorization: Bearer <token>` header.
  - Long-lived **JWT Refresh Token** (`7d`) stored in an `HttpOnly`, `Secure` (in production), `SameSite=Lax/None` cookie, rotated on refresh and cleared on logout.
- **Role & Status Enforcement:**
  - `requireAuth` validates JWT signature and fetches live user status (`role`, `accountStatus`, `villageId`) so revoked/unapproved accounts cannot act with stale tokens.
  - `requireRole(...roles)` enforces strict endpoint access (`citizen`, `officer`, `super_admin`).
  - `requireApprovedOfficer` ensures only `accountStatus === 'approved'` officers with a valid `villageId` can invoke officer APIs.
  - **Zero Client Trust:** Every village-scoped query uses `req.user.villageId` derived from the database record — never `req.params.villageId` or `req.body.villageId`.

### 3.2 Private Complaint Photo Protection
- **Public Complaint Photos:** Uploaded to Cloudinary under `smart-village/complaints/public/` with strict MIME (`image/jpeg`, `image/png`, `image/webp`) and size (`<= 5MB`) checks via Multer memory storage.
- **Private Complaint Photos:** Uploaded to Cloudinary with `type: "authenticated"` (not publicly readable by raw URL) under `smart-village/complaints/private/`.
- When an authorized user (the submitting citizen or the assigned village officer) requests a private complaint, the backend verifies ownership/village scope and returns a short-lived signed URL (e.g., 5–10 minutes expiry) via `/api/v1/complaints/:id/photo-url` or embedded in the authorized detail payload. Unauthorized citizens never receive the asset ID or URL.

### 3.3 Secret Protection Controls
- `.gitignore` ignores `.env`, `.env.*`, `server/.env`, `client/.env`, while allowing `*.env.example`.
- Startup config validator (`server/src/config/env.js`) checks required environment variables using Zod without logging their values.
- Centralized error handler sanitizes stack traces and environment details in responses.

## 4. Excel & Location Data Architecture
- **Startup Indexing:** On server boot, `excelLocationService` reads `data/village_location_directory.xlsx`, `data/village_statistics.xlsx`, and `data/village_reconciliation.json` once via SheetJS (`xlsx`), building O(1) lookup maps:
  - `states[]`
  - `districtsByStateCode`
  - `subdistrictsByDistrictCode`
  - `villagesBySubdistrictCode`
  - `villageByCode` (with full hierarchy chain + matched baseline stats if available)
- **Immutable Baseline + MongoDB Overlay:**
  - Excel files are treated as read-only source baselines.
  - `villageStatsService` merges Excel baseline values with the latest MongoDB `statisticCorrections` per `(villageId, fieldName)`, returning `{ currentValue, originalValue, isCorrected, lastUpdatedAt }` for transparency.

## 5. Real-Time Notification Architecture
- Socket.IO server shares the Express HTTP server.
- Socket handshake middleware verifies the JWT access token before allowing connection and joins the socket exclusively to `user:<userId>`.
- No broadcast rooms for citizen complaints:
  - New complaint -> persisted in MongoDB + emitted only to `user:<approvedOfficerId>` (if an approved officer exists for that village).
  - Status update / Soft-delete -> persisted in MongoDB + emitted only to `user:<complaint.citizenId>`.
- Notifications store translation keys + structured metadata so the frontend renders them in the recipient's currently selected language (`en`, `hi`, `kn`).

## 6. Deployment Topology (Phase 12)
- **Frontend:** Vercel (static SPA build from `client/`, `VITE_API_BASE_URL` & `VITE_SOCKET_URL` configured as public env vars).
- **Backend:** Render Web Service (`server/`, persistent HTTP + WebSocket support, CORS locked to Vercel origin, secrets stored in Render Environment Groups).
- **Database:** MongoDB Atlas (TLS enforced, IP/network access configured, dedicated least-privilege DB user).
- **Media:** Cloudinary (separate public & authenticated upload presets/folders).
