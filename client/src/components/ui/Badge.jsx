import { Lock, Globe2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import {
  getComplaintStatusLabel,
  getOfficerStatusLabel,
  getProjectStatusLabel
} from '../../lib/constants';

const STATUS_STYLES = {
  SUBMITTED: 'bg-slate-100 text-slate-700 border-slate-200',
  ASSIGNED_TO_OFFICER: 'bg-blue-50 text-blue-800 border-blue-200',
  WORK_STARTED: 'bg-amber-50 text-amber-800 border-amber-200',
  IN_PROGRESS: 'bg-civicTeal-50 text-civicTeal-700 border-civicTeal-100',
  RESOLVED: 'bg-civicGreen-50 text-civicGreen-700 border-civicGreen-100',
  PLANNED: 'bg-slate-100 text-slate-700 border-slate-200',
  ONGOING: 'bg-civicTeal-50 text-civicTeal-700 border-civicTeal-100',
  ON_HOLD: 'bg-amber-50 text-amber-800 border-amber-200',
  COMPLETED: 'bg-civicGreen-50 text-civicGreen-700 border-civicGreen-100',
  CANCELLED: 'bg-red-50 text-red-800 border-red-200',
  pending: 'bg-amber-50 text-amber-800 border-amber-200',
  approved: 'bg-civicGreen-50 text-civicGreen-700 border-civicGreen-100',
  rejected: 'bg-red-50 text-red-800 border-red-200'
};

export function StatusBadge({ status, domain = 'complaint' }) {
  useTranslation();
  const style = STATUS_STYLES[status] || 'bg-subtle text-ink-primary border-border';
  const label =
    domain === 'complaint'
      ? getComplaintStatusLabel(status)
      : domain === 'project'
        ? getProjectStatusLabel(status)
        : getOfficerStatusLabel(status);

  return (
    <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${style}`}>
      {label}
    </span>
  );
}

export function VisibilityBadge({ visibility }) {
  const { t } = useTranslation();
  const isPrivate = visibility === 'private';
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium ${
        isPrivate
          ? 'border-navy-200 bg-navy-50 text-navy-900'
          : 'border-border bg-canvas text-ink-secondary'
      }`}
    >
      {isPrivate ? <Lock className="h-3 w-3" /> : <Globe2 className="h-3 w-3" />}
      {isPrivate ? t('common.private') : t('common.public')}
    </span>
  );
}
