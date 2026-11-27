# Requirements Specification — Smart Village Informatics & Development Dashboard

## 1. Functional Requirements

### 1.1 Public & Onboarding Flows
- **Start / Landing Page:** Introduces the civic platform with clear value proposition, language switcher (`en`, `hi`, `kn`), and a **Get Started** CTA navigating to Role Selection, plus direct Login access.
- **Role Selection Page:** Displays only **Citizen** and **Village Officer**. Super Admin must never appear publicly.
- **Citizen Registration:**
  - Fields: Name, Mobile Number, Password, Confirm Password, State -> District -> Taluk/Sub-district -> Village (cascading dropdowns sourced from official LGD directory), Preferred Language.
  - Unique normalized phone number; bcrypt hashed password; no fake `phoneVerified` flag; no OTP in v1.
  - Stores verified `villageId` (official LGD village code) in MongoDB.
- **Village Officer Registration:**
  - Fields: Name, Mobile Number, Password, Confirm Password, Requested Village (cascading LGD dropdowns), Preferred Language.
  - Account created with `accountStatus: "pending"`.
  - Dedicated **Pending / Rejected Status Page** when logging in before approval or after rejection.
  - Rejected officers can reapply for a village using their existing account without creating duplicate phone records.
- **Login:** Role-aware login flow using mobile number + password (Super Admin signs in via the same authenticated endpoint or hidden admin sign-in route without appearing in public role pickers).

### 1.2 Citizen Capabilities (Scoped Strictly to Registered Village)
- **Dashboard & Village Info:** Village Overview, Population Statistics (total, households, male, female, ratios), and Village Facilities (hospitals, schools). Reflects officer-approved MongoDB corrections over baseline Excel values.
- **All Village Complaints:** Read-only feed of non-deleted `public` complaints in the citizen's village. Displays category, description, photo, status, and status history. **Must never expose complainant name, phone, or ID.**
- **Raise Complaint:**
  - 15 standardized categories (`Water Supply`, `Roads & Transportation`, `Electricity`, `Street Lights`, `Drainage & Sewage`, `Waste Management`, `Sanitation & Cleanliness`, `Healthcare`, `Education`, `Public Facilities`, `Agriculture & Irrigation`, `Drinking Water Quality`, `Government Services`, `Public Safety`, `Other`).
  - Conditional text input required when `Other` is selected.
  - Description, optional image upload, visibility (`Public` or `Private`).
  - Auto-derived `citizenId`, `citizenName`, `villageId`, `createdAt`, initial status `Submitted`.
- **My Complaints:** Citizen's own complaints with filters (`All`, `Public`, `Private`). View complaint details and full status timeline. Citizens cannot edit or delete submitted complaints.
- **Village Projects:** Read-only list and detail view of development projects in their village, including budget, timeline, progress percentage, status, and progress history.
- **Notifications:** Persistent + real-time updates solely for their own complaints (status updates and deletion notices with reason), unread badge, mark-as-read, deep-link to complaint.
- **Preferences & Session:** Switch language (`en`, `hi`, `kn`) anytime without logout (persisted to account); logout with confirmation dialog.

### 1.3 Village Officer Capabilities (Scoped Strictly to Assigned Village)
- **Officer Dashboard & Village Overview:** Operational summary of village complaints by status, active projects, and village statistics.
- **Manage Complaints:**
  - View all non-deleted `public` and `private` complaints in assigned village; filter by status and category.
  - Inspect full complaint details, complainant identity, photos (including private photos via authorized access), and status history.
  - Update complaint status across 5 states (`Submitted`, `Assigned to Officer`, `Work Started`, `In Progress`, `Resolved`; direct jump to `Resolved` allowed) with mandatory progress description, timestamp, and officer attribution.
  - Soft-delete invalid complaints with a **mandatory reason** (`deletedBy`, `deletedAt`, `deletionReason`), removing from active lists immediately while preserving audit records and notifying the submitting citizen.
- **Manage Development Projects:**
  - Create, edit, and update progress (`0–100`) and status (`Planned`, `Ongoing`, `On Hold`, `Completed`, `Cancelled`) with timestamped progress history notes.
  - No worker/technician dispatch functionality.
- **Village Statistics Management:**
  - View Excel-sourced baseline statistics alongside current effective values.
  - Submit corrections for permitted fields with a mandatory reason, preserving original values and displaying full correction history.
- **Notifications:** Persistent + real-time notifications for new complaints submitted in their assigned village.

### 1.4 Super Admin Capabilities (Strictly Scoped)
- Created securely via backend seed script (no public registration, no public role button).
- View list of Village Officer applications (pending / approved / rejected).
- Inspect application details (applicant name, phone, requested village hierarchy, current village officer occupancy check).
- Approve application (enforcing at most **one approved officer per village** with database-level concurrency protection) or Reject with optional/clear reason.
- Zero access to complaint management or project management modules.

### 1.5 Location & Excel Data Requirements
- Official Indian administrative hierarchy (preferring LGD — Local Government Directory, Govt. of India): `state_code`, `state_name`, `district_code`, `district_name`, `subdistrict_code`, `subdistrict_name`, `village_code`, `village_name`.
- Stored cleanly in `data/village_location_directory.xlsx` separate from existing village statistics.
- Source provenance recorded (source name, URL, download date, version, licensing/terms).
- Safe matching of existing statistics to official `village_code` — never silently guess ambiguous duplicate village names; output unmatched/ambiguous reconciliation reports.
- Parsed server-side using SheetJS (`xlsx`); never ship or parse large Excel workbooks in the browser.

### 1.6 Multilingual Requirements
- Full support for **English (`en`)**, **Hindi (`hi`)**, and **Kannada (`kn`)**.
- Language switcher present across public, auth, citizen, officer, and admin screens.
- Language-independent enum codes stored in MongoDB; UI labels, validation messages, statuses, categories, and notifications translated dynamically in React.
- Web fonts loaded for crisp Devanagari and Kannada rendering.

## 2. Non-Functional Requirements
- **Security:** Helmet, strict CORS, rate limiting, Zod validation, bcrypt, JWT + secure HttpOnly refresh cookies, RBAC + village-scope guards, validated file uploads (MIME/size/extension), private media protection via signed/authenticated URLs.
- **Responsiveness:** Mobile-first design (360px+), tablet (768px+), desktop (1280px+). Citizen mobile bottom navigation; Officer mobile drawer + desktop sidebar.
- **Observability & Auditability:** Complete complaint status history, soft-delete audit metadata, project progress history, and statistic correction audit log.

## 3. Acceptance Criteria Checklist (25 Verification Gates)
1. [ ] Citizen can register and log in.
2. [ ] Duplicate mobile numbers are rejected.
3. [ ] Citizen can only access their village.
4. [ ] Officer registration remains pending until approval.
5. [ ] Super Admin can approve or reject an officer.
6. [ ] Two officers cannot both be approved for the same village.
7. [ ] Officer can only manage their assigned village.
8. [ ] Citizen can submit public and private complaints.
9. [ ] Other citizens can see public complaints but never private complaints.
10. [ ] Public complaint responses never expose the complainant's identity.
11. [ ] Citizens can view only their own private complaints.
12. [ ] Officer can update complaint status and add progress descriptions.
13. [ ] Officer can soft-delete a complaint with a reason.
14. [ ] The complainant receives the deletion notification.
15. [ ] Citizen receives their complaint status notifications.
16. [ ] Officer receives new complaint notifications.
17. [ ] Officer can create and update projects.
18. [ ] Citizen cannot modify projects.
19. [ ] Excel data maps to the correct village.
20. [ ] Incorrect or unmatched village records are reported.
21. [ ] Statistics corrections preserve original values.
22. [ ] Language switching works throughout the application.
23. [ ] All important pages work on mobile and desktop.
24. [ ] Unauthorized requests are rejected by the backend.
25. [ ] No secrets are exposed in frontend bundles, Git history or logs.

## 4. Pending Decisions & Unresolved Requirements
These items must be confirmed by the project owner before implementing the affected features:

| ID | Topic | Open Question | Affected Phase |
| :--- | :--- | :--- | :--- |
| **Q1** | Unassigned village complaints | What happens if a village has no approved Village Officer when a citizen submits a complaint? (e.g., allow submission & queue with status `Submitted` until an officer is approved, or block submission with a clear notice?) | Phase 8 / 9 |
| **Q2** | Password recovery without OTP | How should password recovery work in v1 without OTP? (e.g., hide/disable self-service reset and provide officer/admin support guidance, use security questions, or add email reset?) | Phase 4 / 5 |
| **Q3** | Project deletion | Should Village Officers be allowed to delete (soft-delete) projects, or only mark them as `Cancelled`? | Phase 7 |
| **Q4** | Correctable statistics | Exactly which of the 6 numeric Excel fields (`totalPopulation`, `totalHouseholds`, `malePopulation`, `femalePopulation`, `hospitalsCount`, `schoolsCount`) may officers correct, and should cross-field consistency checks apply (e.g., `male + female <= totalPopulation`)? | Phase 6 |
| **Q5** | Manual village records | Which additional village records (if any) should officers be able to add manually beyond correcting the existing numeric stats (e.g., named school/hospital directory entries, emergency contacts, panchayat office info)? | Phase 6 |
| **Q6** | Existing Excel dataset & geographic scope | Where is the existing village statistics Excel file, and which state(s)/district(s) does it cover so we import the right LGD hierarchy? | Phase 2 |
