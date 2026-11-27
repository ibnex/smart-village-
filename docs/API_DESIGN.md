# API Design — Smart Village Informatics & Development Dashboard

## 1. API Conventions
- **Base Path:** `/api/v1`
- **Content-Type:** `application/json` (`multipart/form-data` only for complaint creation with optional image).
- **Authentication:** `Authorization: Bearer <accessToken>` + `HttpOnly` refresh token cookie.
- **Success Envelope:**
  ```json
  {
    "success": true,
    "message": "Optional status message",
    "data": {},
    "meta": { "page": 1, "limit": 20, "total": 45 }
  }
  ```
- **Error Envelope:**
  ```json
  {
    "success": false,
    "error": {
      "code": "VALIDATION_ERROR",
      "message": "Human-readable safe error message",
      "details": []
    }
  }
  ```
- **Security Rule:** Endpoints never accept `villageId`, `citizenId`, `officerId`, or `role` overrides from authenticated citizens/officers; these are always derived from `req.user`.

---

## 2. Endpoint Reference

### 2.1 Health
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/health` | Public | Returns service status, MongoDB connectivity state, and Excel location index status (no secrets). |

### 2.2 Location Directory (Public Read-Only from Server-Indexed LGD Excel)
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/locations/states` | Public | List states (`state_code`, `state_name`). |
| `GET` | `/api/v1/locations/districts?stateCode=` | Public | List districts for a state. |
| `GET` | `/api/v1/locations/subdistricts?districtCode=` | Public | List taluks/sub-districts for a district. |
| `GET` | `/api/v1/locations/villages?subdistrictCode=` | Public | List villages (`village_code`, `village_name`) for a sub-district. |
| `GET` | `/api/v1/locations/villages/:villageCode` | Public | Return full administrative hierarchy for a valid LGD `village_code`. |

### 2.3 Authentication & Account
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/v1/auth/register/citizen` | Public (Rate-limited) | Register citizen with validated LGD `villageCode`, normalized phone, bcrypt password. |
| `POST` | `/api/v1/auth/register/officer` | Public (Rate-limited) | Submit officer registration (`accountStatus: 'pending'`) for `requestedVillageCode`. |
| `POST` | `/api/v1/auth/officer/reapply` | Rejected Officer | Reapply with a new or same `requestedVillageCode` without creating duplicate accounts. |
| `POST` | `/api/v1/auth/login` | Public (Rate-limited) | Authenticate by mobile + password (+ optional expected role check on public forms). Issues access token + refresh cookie. |
| `POST` | `/api/v1/auth/refresh` | Cookie | Rotates refresh token and issues new access token. |
| `POST` | `/api/v1/auth/logout` | Authenticated | Clears refresh cookie. |
| `GET` | `/api/v1/auth/me` | Authenticated | Returns current user profile, role, `accountStatus`, village hierarchy, and `preferredLanguage`. |
| `PATCH` | `/api/v1/auth/me/language` | Authenticated | Persists `preferredLanguage` (`en`, `hi`, `kn`) without requiring logout. |

*(Password recovery endpoint intentionally withheld until Decision Q2 is finalized.)*

### 2.4 Village Dashboard & Statistics (Derived `req.user.villageId`)
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/village/overview` | Citizen, Approved Officer | Village hierarchy metadata, officer assignment status, effective key stats, recent project/complaint counts. |
| `GET` | `/api/v1/village/statistics` | Citizen, Approved Officer | Full village demographic & facility statistics showing effective values, baseline Excel values, and correction flags. |
| `GET` | `/api/v1/village/statistics/corrections` | Approved Officer | Chronological audit log of all statistic corrections for the officer's village. |
| `POST` | `/api/v1/village/statistics/corrections` | Approved Officer | Submit a correction for a permitted field with mandatory `correctionReason` (baseline Excel never overwritten). |

### 2.5 Complaints
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/v1/complaints` | Citizen | Create complaint (`multipart/form-data` supporting optional image). Auto-assigns `villageId`, `citizenId`, `SUBMITTED`. Notifies approved officer. |
| `GET` | `/api/v1/complaints/public` | Citizen | Paginated list of non-deleted `public` complaints in citizen's village. **Complainant name, phone, and citizenId are stripped.** |
| `GET` | `/api/v1/complaints/mine?visibility=all\|public\|private` | Citizen | Paginated list of authenticated citizen's own non-deleted complaints. |
| `GET` | `/api/v1/complaints/manage?status=&category=&visibility=` | Approved Officer | All non-deleted public & private complaints for officer's assigned village, including complainant info. |
| `GET` | `/api/v1/complaints/:id` | Citizen (authorized), Approved Officer (same village) | Detailed complaint + full `statusHistory`. Rejects cross-village access (`403`) and other citizens' private complaints (`403/404`). Strips complainant PII if requester is another citizen viewing a public complaint. |
| `GET` | `/api/v1/complaints/:id/photo-url` | Authorized Citizen / Assigned Officer | Generates short-lived signed Cloudinary URL for private complaint photos (or returns safe URL for public photos) after strict authorization check. |
| `PATCH` | `/api/v1/complaints/:id/status` | Approved Officer | Updates `status` and appends progress `note` to `statusHistory`. Notifies submitting citizen only. |
| `DELETE` | `/api/v1/complaints/:id` | Approved Officer | Soft-deletes complaint with mandatory `deletionReason`. Immediately hidden from standard queries; notifies submitting citizen with reason. |

### 2.6 Development Projects
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/projects?status=&category=` | Citizen, Approved Officer | Lists projects belonging to `req.user.villageId`. |
| `GET` | `/api/v1/projects/:id` | Citizen, Approved Officer | Returns single project + `progressHistory` (enforces same village). |
| `POST` | `/api/v1/projects` | Approved Officer | Creates a new project for `req.user.villageId`. |
| `PATCH` | `/api/v1/projects/:id` | Approved Officer | Edits project metadata (`projectName`, `category`, `description`, `budget`, `startDate`, `expectedEndDate`). |
| `PATCH` | `/api/v1/projects/:id/progress` | Approved Officer | Updates `progress` (`0–100`), `status`, and appends timestamped progress note to `progressHistory`. |

*(Project deletion endpoint withheld pending Decision Q3.)*

### 2.7 Notifications
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/notifications?unreadOnly=false` | Citizen, Approved Officer | Lists authenticated user's persistent notifications. |
| `GET` | `/api/v1/notifications/unread-count` | Citizen, Approved Officer | Returns `{ unreadCount }`. |
| `PATCH` | `/api/v1/notifications/:id/read` | Owner only | Marks a single notification read. |
| `PATCH` | `/api/v1/notifications/read-all` | Authenticated | Marks all user's notifications read. |

### 2.8 Super Admin (Officer Approval Only)
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/admin/officer-requests?status=pending\|approved\|rejected` | Super Admin | Lists officer applications with resolved village hierarchy & existing approved officer indicator. |
| `GET` | `/api/v1/admin/officer-requests/:id` | Super Admin | Detailed view of a single officer application. |
| `POST` | `/api/v1/admin/officer-requests/:id/approve` | Super Admin | Approves officer; sets `villageId = requestedVillageId`, `accountStatus = 'approved'`. Returns `409 CONFLICT` if village already has an approved officer. |
| `POST` | `/api/v1/admin/officer-requests/:id/reject` | Super Admin | Rejects officer with `rejectionReason`, setting `accountStatus = 'rejected'`. |

---

## 3. Socket.IO Event Contract
- **Authentication:** `io.use(socketAuth)` verifies JWT access token on handshake; disconnects unauthorized sockets immediately.
- **Room Assignment:** Server joins socket to `user:${socket.user.id}` only. Client cannot join arbitrary rooms.
- **Server -> Client Events:**
  - `notification:new` — Emits newly saved notification document (with i18n keys + metadata).
  - `notification:unread_count` — Emits `{ unreadCount }`.
