# Database Design — Smart Village Informatics & Development Dashboard

## 1. Storage Split Strategy
- **MongoDB Atlas (Mongoose):** Stores all dynamic operational data: `users`, `complaints`, `projects`, `notifications`, and `statisticCorrections`.
- **Excel Workbooks (`data/`):** Immutable reference source for the official LGD location hierarchy (`village_location_directory.xlsx`) and baseline village statistics (`village_statistics.xlsx`), indexed server-side via SheetJS.
- **Canonical Identifiers:** All MongoDB documents reference villages by their official LGD `village_code` stored as a normalized string in `villageId` (e.g., `"612345"`), never by ambiguous village names alone.
- **Language-Independent Enums:** All statuses, roles, categories, and notification types are stored as canonical enum keys in MongoDB and translated to `en`, `hi`, or `kn` in React.

---

## 2. Collection Schemas

### 2.1 `users`
Unified collection for Citizens, Village Officers, and the seeded Super Admin.

| Field | Type | Required | Constraints / Notes |
| :--- | :--- | :--- | :--- |
| `_id` | ObjectId | Auto | Primary key |
| `name` | String | Yes | Trimmed, 2–100 chars |
| `phone` | String | Yes | Unique normalized 10-digit Indian mobile (e.g. `9876543210`) |
| `passwordHash` | String | Yes | bcrypt hash (`select: false` by default) |
| `role` | String (Enum) | Yes | `'citizen' \| 'officer' \| 'super_admin'` |
| `villageId` | String | Conditional | Required for `citizen` and `approved` `officer`; official LGD `village_code`. Null for `pending`/`rejected` officers and `super_admin`. |
| `requestedVillageId` | String | Conditional | Required for `officer` applications; official LGD `village_code`. |
| `accountStatus` | String (Enum) | Conditional | Officer only: `'pending' \| 'approved' \| 'rejected'`. Null/omitted for citizens & super admin. |
| `rejectionReason` | String | No | Populated when Super Admin rejects an officer application. |
| `reviewedBy` | ObjectId (`users`) | No | Super Admin ID who approved/rejected. |
| `reviewedAt` | Date | No | Approval/rejection timestamp. |
| `preferredLanguage` | String (Enum) | Yes | `'en' \| 'hi' \| 'kn'`, default `'en'` |
| `createdAt` | Date | Auto | Mongoose timestamp |
| `updatedAt` | Date | Auto | Mongoose timestamp |

**Indexes:**
1. `{ phone: 1 }` — `unique: true` (prevents duplicate mobile numbers across all roles).
2. `{ villageId: 1 }` — `unique: true`, `partialFilterExpression: { role: 'officer', accountStatus: 'approved', villageId: { $type: 'string' } }`
   - **Concurrency Guarantee:** Enforces at the MongoDB engine level that **at most one approved Village Officer** can ever exist for any `villageId`, even under simultaneous approval clicks.
3. `{ role: 1, accountStatus: 1, createdAt: -1 }` — Fast Super Admin queue queries.
4. `{ villageId: 1, role: 1 }` — Fast village lookup.

**Officer Re-application Flow:**
When a `rejected` officer reapplies, the backend updates their existing `users` document (`requestedVillageId`, resets `accountStatus: 'pending'`, clears `rejectionReason`), preserving their unique phone record without duplicate accounts.

---

### 2.2 `complaints`
Tracks citizen complaints with strict public/private visibility, status timeline, and soft-delete audit metadata.

| Field | Type | Required | Constraints / Notes |
| :--- | :--- | :--- | :--- |
| `_id` | ObjectId | Auto | Primary key |
| `complaintNumber` | String | Yes | Human-readable unique ticket ID (e.g., `CMP-2026-000142`) |
| `villageId` | String | Yes | Derived from `req.user.villageId` |
| `citizenId` | ObjectId (`users`) | Yes | Derived from `req.user._id` |
| `citizenNameSnapshot` | String | Yes | Snapshot of citizen name (stripped from public citizen API responses) |
| `category` | String (Enum) | Yes | One of 15 canonical keys (`WATER_SUPPLY`, `ROADS_TRANSPORTATION`, ..., `OTHER`) |
| `otherCategoryText` | String | Conditional | Required when `category === 'OTHER'`, max 100 chars |
| `description` | String | Yes | Trimmed, 10–2000 chars |
| `visibility` | String (Enum) | Yes | `'public' \| 'private'` |
| `photo` | Subdocument | No | `{ publicId, accessMode ('public' \| 'authenticated'), mimeType, bytes }` |
| `status` | String (Enum) | Yes | `'SUBMITTED' \| 'ASSIGNED_TO_OFFICER' \| 'WORK_STARTED' \| 'IN_PROGRESS' \| 'RESOLVED'`, default `'SUBMITTED'` |
| `statusHistory` | Array | Yes | `[{ status, note, updatedBy, updatedByNameSnapshot, updatedByRole, updatedAt }]` |
| `isDeleted` | Boolean | Yes | Default `false` (soft delete flag) |
| `deletedBy` | ObjectId (`users`) | No | Officer who soft-deleted |
| `deletedByNameSnapshot` | String | No | Officer name snapshot |
| `deletedAt` | Date | No | Deletion timestamp |
| `deletionReason` | String | No | Mandatory when `isDeleted === true` |
| `createdAt` | Date | Auto | Mongoose timestamp |
| `updatedAt` | Date | Auto | Mongoose timestamp |

**Indexes:**
1. `{ villageId: 1, isDeleted: 1, visibility: 1, createdAt: -1 }` — Fast "All Village Complaints" and Officer feed.
2. `{ citizenId: 1, isDeleted: 1, visibility: 1, createdAt: -1 }` — Fast "My Complaints" with visibility filter.
3. `{ villageId: 1, isDeleted: 1, status: 1, category: 1 }` — Officer status/category filters.
4. `{ complaintNumber: 1 }` — `unique: true`.

---

### 2.3 `projects`
Tracks village development projects managed solely by the assigned Village Officer.

| Field | Type | Required | Constraints / Notes |
| :--- | :--- | :--- | :--- |
| `_id` | ObjectId | Auto | Primary key |
| `villageId` | String | Yes | Derived from `req.user.villageId` |
| `officerId` | ObjectId (`users`) | Yes | Creating officer's `_id` |
| `officerName` | String | Yes | Snapshot of officer's name |
| `projectName` | String | Yes | Trimmed, 3–150 chars |
| `category` | String (Enum) | Yes | Standardized development category (e.g., `INFRASTRUCTURE`, `WATER`, `EDUCATION`, `HEALTHCARE`, `SANITATION`, `ENERGY`, `AGRICULTURE`, `OTHER`) |
| `description` | String | Yes | Trimmed, 10–3000 chars |
| `budget` | Number | Yes | Non-negative INR amount |
| `startDate` | Date | Yes | Project start date |
| `expectedEndDate` | Date | Yes | Must be `>= startDate` |
| `progress` | Number | Yes | Integer `0` to `100`, default `0` |
| `status` | String (Enum) | Yes | `'PLANNED' \| 'ONGOING' \| 'ON_HOLD' \| 'COMPLETED' \| 'CANCELLED'`, default `'PLANNED'` |
| `progressHistory` | Array | Yes | `[{ progress, status, note, updatedBy, updatedByNameSnapshot, updatedAt }]` |
| `createdAt` | Date | Auto | Mongoose timestamp |
| `updatedAt` | Date | Auto | Mongoose timestamp |

**Indexes:**
1. `{ villageId: 1, status: 1, createdAt: -1 }` — Village project listings & filters.

---

### 2.4 `notifications`
Persistent per-user notifications synchronized with Socket.IO real-time events.

| Field | Type | Required | Constraints / Notes |
| :--- | :--- | :--- | :--- |
| `_id` | ObjectId | Auto | Primary key |
| `recipientId` | ObjectId (`users`) | Yes | Strictly the single authorized recipient |
| `villageId` | String | Yes | Associated LGD `village_code` |
| `type` | String (Enum) | Yes | `'COMPLAINT_CREATED' \| 'COMPLAINT_STATUS_UPDATED' \| 'COMPLAINT_DELETED'` |
| `titleKey` | String | Yes | i18n key (e.g., `notifications.complaintStatusUpdated.title`) |
| `messageKey` | String | Yes | i18n key (e.g., `notifications.complaintStatusUpdated.body`) |
| `metadata` | Mixed Object | No | Interpolation payload (`complaintNumber`, `status`, `category`, `deletionReason`) |
| `entityType` | String (Enum) | Yes | `'complaint' \| 'project'` |
| `entityId` | ObjectId | Yes | Reference ID for click-through navigation |
| `isRead` | Boolean | Yes | Default `false` |
| `readAt` | Date | No | Timestamp when marked read |
| `createdAt` | Date | Auto | Mongoose timestamp |

**Indexes:**
1. `{ recipientId: 1, isRead: 1, createdAt: -1 }` — Fast unread count and sorted inbox.

---

### 2.5 `statisticCorrections`
Immutable append-only audit log of Village Officer corrections to baseline Excel statistics.

| Field | Type | Required | Constraints / Notes |
| :--- | :--- | :--- | :--- |
| `_id` | ObjectId | Auto | Primary key |
| `villageId` | String | Yes | Derived from `req.user.villageId` |
| `fieldName` | String (Enum) | Yes | Permitted fields (final list pending Decision Q4; e.g., `totalPopulation`, `totalHouseholds`, `malePopulation`, `femalePopulation`, `hospitalsCount`, `schoolsCount`) |
| `originalValue` | Number | Yes | Original unmodified Excel baseline value (or `null` if missing in Excel) |
| `previousValue` | Number | Yes | Effective value right before this correction |
| `correctedValue` | Number | Yes | Non-negative integer |
| `correctionReason` | String | Yes | Mandatory explanation, 5–500 chars |
| `updatedBy` | ObjectId (`users`) | Yes | Officer `_id` |
| `updatedByNameSnapshot` | String | Yes | Officer name snapshot |
| `updatedAt` | Date | Auto | Correction timestamp |

**Indexes:**
1. `{ villageId: 1, fieldName: 1, updatedAt: -1 }` — Fast resolution of latest effective value per field and complete correction history.
