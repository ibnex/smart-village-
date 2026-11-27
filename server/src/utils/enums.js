export const ROLES = Object.freeze({
  CITIZEN: 'citizen',
  OFFICER: 'officer',
  SUPER_ADMIN: 'super_admin'
});

export const OFFICER_ACCOUNT_STATUSES = Object.freeze({
  PENDING: 'pending',
  APPROVED: 'approved',
  REJECTED: 'rejected'
});

export const LANGUAGES = Object.freeze(['en', 'hi', 'kn']);

export const COMPLAINT_CATEGORIES = Object.freeze([
  'WATER_SUPPLY',
  'ROADS_TRANSPORTATION',
  'ELECTRICITY',
  'STREET_LIGHTS',
  'DRAINAGE_SEWAGE',
  'WASTE_MANAGEMENT',
  'SANITATION_CLEANLINESS',
  'HEALTHCARE',
  'EDUCATION',
  'PUBLIC_FACILITIES',
  'AGRICULTURE_IRRIGATION',
  'DRINKING_WATER_QUALITY',
  'GOVERNMENT_SERVICES',
  'PUBLIC_SAFETY',
  'OTHER'
]);

export const COMPLAINT_VISIBILITIES = Object.freeze(['public', 'private']);

export const COMPLAINT_STATUSES = Object.freeze([
  'SUBMITTED',
  'ASSIGNED_TO_OFFICER',
  'WORK_STARTED',
  'IN_PROGRESS',
  'RESOLVED'
]);

export const PROJECT_CATEGORIES = Object.freeze([
  'INFRASTRUCTURE',
  'WATER',
  'EDUCATION',
  'HEALTHCARE',
  'SANITATION',
  'ENERGY',
  'AGRICULTURE',
  'PUBLIC_FACILITIES'
]);

export const PROJECT_STATUSES = Object.freeze([
  'PLANNED',
  'ONGOING',
  'ON_HOLD',
  'COMPLETED',
  'CANCELLED'
]);

export const NOTIFICATION_TYPES = Object.freeze([
  'COMPLAINT_CREATED',
  'COMPLAINT_STATUS_UPDATED',
  'COMPLAINT_DELETED'
]);

export const STATISTIC_FIELDS = Object.freeze([
  'totalPopulation',
  'totalHouseholds',
  'malePopulation',
  'femalePopulation',
  'hospitalsCount',
  'schoolsCount'
]);
