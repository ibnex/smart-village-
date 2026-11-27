# Project Context — Smart Village Informatics & Development Dashboard

## 1. Overview
The **Smart Village Informatics & Development Dashboard** is a full-stack, mobile-first civic technology platform designed as a practical, production-minded college project. It provides a single centralized portal where **Citizens** can inspect verified data about their own village, track local development projects, and raise/track civic complaints, while **Village Officers** (approved per village by a protected **Super Admin**) manage complaints, publish project progress, and maintain village statistics.

## 2. Repository Inspection Findings
Inspected workspace: `d:\Design project` (Date: 2026-11-24)

- **Existing application code:** None. The workspace directory is currently empty (`0` files/folders).
- **Version control:** No `.git` repository initialized yet.
- **Local environment verified:**
  - Node.js: `v22.12.0`
  - npm: `10.9.0`
  - Git: `2.49.0.windows.1`
  - Python: `3.14.1` (useful for inspecting/validating datasets if needed, though production Excel parsing will use Node.js + SheetJS)

### Missing Assets Identified During Inspection
1. **Existing Village Statistics Excel File:** The project specification states an existing Excel dataset exists with 7 fields (`Village name`, `Total population`, `Total households`, `Male population`, `Female population`, `Number of hospitals`, `Number of schools`), but no Excel file is currently present in `d:\Design project`. This file is needed in Phase 2 to reconcile against official LGD codes.
2. **Geographic Scope Confirmation:** Official LGD (Local Government Directory) data spans ~660,000+ villages across India. Knowing which state(s) / district(s) / taluk(s) the existing statistics file covers will ensure the workbook and import pipeline are both complete for the target region and performant.
3. **Environment Credentials (Needed in Phase 3/5/8/12):** MongoDB Atlas URI, Cloudinary credentials, and local Super Admin bootstrap credentials will be stored strictly in an untracked `server/.env` file and never committed.

## 3. Core Stakeholders & Roles
| Role | Public Registration? | Scope | Core Responsibilities |
| :--- | :--- | :--- | :--- |
| **Citizen** | Yes | Single registered village | View village stats & facilities, view public village complaints (anonymized), submit public/private complaints, track own complaints, view village projects, receive complaint notifications. |
| **Village Officer** | Yes (requires approval) | Single assigned village (max 1 approved officer/village) | Manage all village complaints (public & private), update status/notes, soft-delete invalid complaints with reason, create/edit/update development projects, correct permitted village statistics with audit trail. |
| **Super Admin** | **No** (hidden; seeded securely) | System-wide officer onboarding only | Review pending Village Officer requests, approve or reject applications. No complaint or project management features. |

## 4. Target Technology Stack
- **Frontend (`client/`):** React, Vite, Tailwind CSS, React Router, Axios, TanStack Query, Recharts, Lucide React, React Hook Form, Zod, `i18next` + `react-i18next`, Socket.IO Client.
- **Backend (`server/`):** Node.js, Express.js, MongoDB Atlas + Mongoose, JWT + bcrypt, Zod, Socket.IO, Multer + Cloudinary, SheetJS (`xlsx`), Helmet, CORS, `express-rate-limit`, `dotenv`.
- **Data Layer (`data/`):** Official LGD Excel location directory (`data/village_location_directory.xlsx`) + original village statistics workbook + reconciliation logs/mappings.

## 5. Non-Negotiable Engineering Principles
1. **Backend-Enforced Security:** Never trust `villageId`, `role`, `citizenId`, or `officerId` from the client. Derive identity and village scope from authenticated JWT + MongoDB state.
2. **Strict Secret Hygiene:** Zero credentials in source code, frontend bundles, logs, error responses, or `.env.example`.
3. **Data Honesty & Provenance:** Never fabricate village names, LGD codes, or statistics. Never overwrite original Excel files; store officer corrections separately in MongoDB.
4. **Civic-Grade Mobile-First UI/UX:** Authentic, uncluttered public-service design tailored for mobile phones first, then tablets and desktops, with full English (`en`), Hindi (`hi`), and Kannada (`kn`) support.
5. **Phase-by-Phase Execution:** Build, test, and verify one phase at a time while keeping documentation updated.
