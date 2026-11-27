# UI/UX Design Guidelines — Smart Village Informatics & Development Dashboard

## 1. Design Philosophy
This platform must look and feel like an **authentic, trustworthy Indian civic-tech digital public service** — calm, clear, authoritative, and effortless to use on a mid-range Android smartphone as well as on a desktop workstation.

### Explicitly Avoid
- Generic AI SaaS templates with dark neon glows, purple gradients, or floating glassmorphic cards.
- Oversized `rounded-3xl` bubble cards, heavy drop shadows, or repetitive identical 4-KPI-card layouts on every page.
- Decorative charts that display fabricated or redundant numbers.
- Shrinking desktop tables onto mobile screens.

### Aim For
- **Editorial civic clarity:** Strong typographic hierarchy, crisp 1px borders, generous whitespace, and clear visual grouping.
- **Role-authentic layouts:** Citizen pages feel like a clean mobile public-service app; Officer pages feel like a focused municipal operations workspace; Super Admin feels like a clean verification desk.
- **Purposeful data visualization:** Only render Recharts graphics where they communicate real proportions (e.g., Male/Female demographic split, Village Complaint Status breakdown, Project Progress distribution).

---

## 2. Design Tokens

### 2.1 Color Palette
| Token | Hex | Usage |
| :--- | :--- | :--- |
| `--color-navy-900` | `#0F2942` | Primary brand identity, headers, primary headings, active nav |
| `--color-navy-800` | `#173B5E` | Primary buttons, hover states |
| `--color-green-700` | `#1E6B4B` | Civic growth accent, positive/resolved states, officer verification CTA |
| `--color-teal-700` | `#1F6E7A` | Secondary accent, active progress bars, links, in-progress states |
| `--color-canvas` | `#F7F6F2` | Warm off-white page background (easier on eyes than harsh `#FFFFFF`) |
| `--color-surface` | `#FFFFFF` | Cards, forms, modals, navigation bars |
| `--color-surface-subtle` | `#EFECE4` | Subtle section bands, table headers, icon wells |
| `--color-border` | `#DDD8CE` | Crisp 1px structural dividers and card outlines |
| `--color-ink-primary` | `#16202A` | Primary body copy (WCAG AAA contrast on canvas/surface) |
| `--color-ink-secondary` | `#4E5D6C` | Metadata, helper text, secondary labels |

### 2.2 Semantic Status Badges
| Domain | Status | Background | Text | Border |
| :--- | :--- | :--- | :--- | :--- |
| Complaint | `Submitted` | `#EEF2F6` | `#334E68` | `#CBD5E1` |
| Complaint | `Assigned to Officer` | `#EBF3FE` | `#1D4ED8` | `#BFDBFE` |
| Complaint | `Work Started` | `#FEF3C7` | `#92400E` | `#FDE68A` |
| Complaint | `In Progress` | `#E6F4F5` | `#155E63` | `#B2DFDB` |
| Complaint | `Resolved` | `#E6F4EC` | `#166534` | `#BBF7D0` |
| Officer / Project | `Pending` / `On Hold` | `#FEF3C7` | `#92400E` | `#FDE68A` |
| Officer / Project | `Approved` / `Completed` | `#E6F4EC` | `#166534` | `#BBF7D0` |
| Officer / Project | `Rejected` / `Cancelled` | `#FDECEC` | `#991B1B` | `#FECACA` |

### 2.3 Typography & Multilingual Script Support
- **Latin UI:** `Plus Jakarta Sans` (headings/numbers with `tabular-nums`) + `Inter` (body/forms).
- **Hindi (Devanagari):** `Noto Sans Devanagari` loaded via Google Fonts with line-height `1.6` so matras never clip.
- **Kannada:** `Noto Sans Kannada` loaded via Google Fonts with line-height `1.65` for crisp vowel signs and conjuncts.
- **Dynamic font stack:** Switching language applies `lang="en" | "hi" | "kn"` on `<html>` so script-specific line-height and font fallbacks apply seamlessly.

---

## 3. Navigation & Responsive Layout Architecture

### 3.1 Breakpoints (Mobile-First)
- **Mobile (`< 768px`):** Primary design target. Single-column rhythm, sticky compact header, `>= 44px` touch targets, full-width primary action buttons, stacked card lists instead of wide tables.
- **Tablet (`768px – 1023px`):** 2-column summary grids, drawer navigation, readable form containers (`max-w-2xl`).
- **Desktop (`>= 1024px`):** Persistent Officer sidebar (`256px`), clean top/side Citizen workspace (`max-w-6xl` content container), structured tables with filter toolbars.

### 3.2 Role-Specific Navigation
- **Public Pages:** Clean civic header bar (Emblem + Brand Title, Language Selector pill, Sign In link).
- **Citizen Navigation:**
  - **Mobile:** Top bar (Village name badge + Notification bell with unread badge + Language menu) + **Bottom Navigation Bar** with 5 clear tabs: `Home`, `Complaints`, `Raise` (prominent primary button), `Projects`, `More` (opens Village Stats, Facilities, Language, Logout).
  - **Desktop:** Top civic navigation bar with clean links + utility menu, keeping content spacious and editorial.
- **Village Officer Navigation:**
  - **Mobile:** Top bar with Drawer toggle + Village badge + Notifications; slide-over navigation drawer listing Dashboard, Village Overview, Manage Complaints, Manage Projects, Village Statistics, Notifications, Language, Logout.
  - **Desktop:** Fixed left sidebar (`256px`) with clear section labels + clean workspace header.
- **Super Admin Navigation:**
  - Minimal top header strictly focused on **Officer Verification Requests**, Language Selector, and Logout.

---

## 4. Screen Inventory & UX Standards

### Public Screens
1. **Start / Landing Page:** Civic emblem, clear headline explaining Smart Village Informatics, 3-pillar service overview (Village Data, Development Projects, Citizen Grievance Tracking), mobile-friendly **Get Started** CTA -> Role Selection, plus Sign In link.
2. **Role Selection:** Two clear tactile cards (**Citizen** vs **Village Officer**) explaining each role's capabilities. Super Admin never shown.
3. **Citizen Registration:** Multi-section mobile-friendly form (Personal Details -> Cascading State/District/Taluk/Village Picker -> Account Security & Language) with inline Zod validation.
4. **Village Officer Registration:** Clean form with Requested Village Picker and clear banner explaining Super Admin verification before activation.
5. **Login:** Role-aware sign-in (Citizen / Village Officer toggle + subtle admin route `/admin/login` or unified phone/password login), language switcher.
6. **Officer Pending / Rejected Status Page:** Clear status timeline for pending verification; for rejected accounts, displays rejection reason and a direct **Update Village & Reapply** flow.

### Citizen Screens
- Citizen Dashboard (village hero strip, key village snapshot, active projects highlights, recent public complaints, quick "Raise Complaint" CTA).
- Village Overview, Population Statistics (with clean gender/household visual breakdown), Village Facilities (Schools & Hospitals).
- All Village Complaints (anonymized public feed with category/status filters).
- Raise Complaint (guided form with 15 categories + conditional `Other`, Public/Private visibility explanation cards, image upload preview).
- My Complaints (segmented tabs: `All`, `Public`, `Private`).
- Complaint Details & Status Timeline (vertical step timeline with officer notes & timestamps).
- Village Projects & Project Details (progress bar, budget, dates, milestone history).
- Notifications, Language Selector, Logout Confirmation Modal.

### Village Officer Screens
- Officer Dashboard (actionable pending complaints queue, project progress summary, village stats snapshot).
- Village Overview.
- Manage Complaints (filter bar by status/category/visibility, responsive card/table list).
- Complaint Detail + Update Status panel + Soft-Delete Confirmation Modal with mandatory reason.
- Manage Projects + Create Project + Edit Project + Update Progress Modal/Drawer (0–100 slider/input + status + note).
- Village Statistics + Correct Statistic Modal (shows Original Excel Value vs Current Value + mandatory reason) + Correction History Audit Table.
- Notifications, Language Selector, Logout Confirmation Modal.

### Super Admin Screens
- Officer Registration Requests Queue (Pending / Approved / Rejected tabs, village occupancy indicator).
- Officer Application Details Drawer/Modal.
- Approve / Reject Confirmation Modal (with mandatory reason on rejection and clear conflict warning if another officer is already approved for that village).

---

## 5. Required Interactive States
Every data-driven screen must implement:
- **Loading state:** Layout-matched skeleton placeholders (not just bare spinners).
- **Empty state:** Clear Lucide icon, helpful explanation, and primary action button where relevant.
- **Error state:** Actionable retry banner with clear localized message.
- **Confirmation dialogs:** Mandatory for Logout, Officer Approve/Reject, and Complaint Soft-Deletion (with reason validation).
- **Zero dead controls:** Every visible button, tab, and link must trigger a real action.
