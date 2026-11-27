import i18n from '../i18n';

export const LANGUAGES = [
  { code: 'en', label: 'English', nativeLabel: 'English' },
  { code: 'hi', label: 'Hindi', nativeLabel: 'हिन्दी' },
  { code: 'kn', label: 'Kannada', nativeLabel: 'ಕನ್ನಡ' }
];

export const COMPLAINT_CATEGORIES = [
  { value: 'WATER_SUPPLY', label: 'Water Supply' },
  { value: 'ROADS_TRANSPORTATION', label: 'Roads & Transportation' },
  { value: 'ELECTRICITY', label: 'Electricity' },
  { value: 'STREET_LIGHTS', label: 'Street Lights' },
  { value: 'DRAINAGE_SEWAGE', label: 'Drainage & Sewage' },
  { value: 'WASTE_MANAGEMENT', label: 'Waste Management' },
  { value: 'SANITATION_CLEANLINESS', label: 'Sanitation & Cleanliness' },
  { value: 'HEALTHCARE', label: 'Healthcare' },
  { value: 'EDUCATION', label: 'Education' },
  { value: 'PUBLIC_FACILITIES', label: 'Public Facilities' },
  { value: 'AGRICULTURE_IRRIGATION', label: 'Agriculture & Irrigation' },
  { value: 'DRINKING_WATER_QUALITY', label: 'Drinking Water Quality' },
  { value: 'GOVERNMENT_SERVICES', label: 'Government Services' },
  { value: 'PUBLIC_SAFETY', label: 'Public Safety' },
  { value: 'OTHER', label: 'Other' }
];

export const COMPLAINT_STATUSES = [
  { value: 'SUBMITTED', label: 'Submitted' },
  { value: 'ASSIGNED_TO_OFFICER', label: 'Assigned to Officer' },
  { value: 'WORK_STARTED', label: 'Work Started' },
  { value: 'IN_PROGRESS', label: 'In Progress' },
  { value: 'RESOLVED', label: 'Resolved' }
];

export const PROJECT_CATEGORIES = [
  { value: 'INFRASTRUCTURE', label: 'Roads & Infrastructure' },
  { value: 'WATER', label: 'Water & Irrigation' },
  { value: 'EDUCATION', label: 'Education & Schools' },
  { value: 'HEALTHCARE', label: 'Healthcare & Clinics' },
  { value: 'SANITATION', label: 'Sanitation & Drainage' },
  { value: 'ENERGY', label: 'Energy & Street Lighting' },
  { value: 'AGRICULTURE', label: 'Agriculture Support' },
  { value: 'PUBLIC_FACILITIES', label: 'Community Facilities' }
];

export const PROJECT_STATUSES = [
  { value: 'PLANNED', label: 'Planned' },
  { value: 'ONGOING', label: 'Ongoing' },
  { value: 'ON_HOLD', label: 'On Hold' },
  { value: 'COMPLETED', label: 'Completed' },
  { value: 'CANCELLED', label: 'Cancelled' }
];

export const STAT_FIELDS = [
  { key: 'totalPopulation', label: 'Total Population', unit: 'residents' },
  { key: 'totalHouseholds', label: 'Total Households', unit: 'households' },
  { key: 'malePopulation', label: 'Male Population', unit: 'residents' },
  { key: 'femalePopulation', label: 'Female Population', unit: 'residents' },
  { key: 'hospitalsCount', label: 'Hospitals & Health Centres', unit: 'facilities' },
  { key: 'schoolsCount', label: 'Schools', unit: 'institutions' }
];

export function getCategoryLabel(code, otherText = '') {
  const base = i18n.t(`enums.complaintCategories.${code}`, { defaultValue: code });
  if (code === 'OTHER' && otherText) return `${base} — ${otherText}`;
  return base;
}

export function getProjectCategoryLabel(code) {
  return i18n.t(`enums.projectCategories.${code}`, { defaultValue: code });
}

export function getComplaintStatusLabel(code) {
  return i18n.t(`enums.complaintStatuses.${code}`, { defaultValue: code });
}

export function getProjectStatusLabel(code) {
  return i18n.t(`enums.projectStatuses.${code}`, { defaultValue: code });
}

export function getOfficerStatusLabel(code) {
  return i18n.t(`enums.officerStatuses.${code}`, { defaultValue: code });
}

export function getStatFieldLabel(key) {
  return i18n.t(`enums.statFields.${key}`, { defaultValue: key });
}

export function formatCurrencyINR(amount) {
  if (typeof amount !== 'number' || Number.isNaN(amount)) return '—';
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0
  }).format(amount);
}

export function formatDate(iso) {
  if (!iso) return '—';
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  }).format(new Date(iso));
}

export function formatDateTime(iso) {
  if (!iso) return '—';
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  }).format(new Date(iso));
}
