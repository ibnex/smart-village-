import { CheckCircle2, Clock } from 'lucide-react';
import { StatusBadge } from '../ui/Badge';
import { formatDateTime } from '../../lib/constants';

export function StatusTimeline({ entries = [], domain = 'complaint' }) {
  if (!entries.length) return null;

  return (
    <ol className="relative space-y-5 border-l-2 border-border pl-6">
      {entries.map((item, idx) => {
        const isLast = idx === entries.length - 1;
        return (
          <li key={`${item.status}-${item.updatedAt}-${idx}`} className="relative">
            <span
              className={`absolute -left-[33px] top-0.5 flex h-6 w-6 items-center justify-center rounded-full border-2 ${
                isLast
                  ? 'border-civicGreen-700 bg-civicGreen-50 text-civicGreen-700'
                  : 'border-border bg-surface text-ink-secondary'
              }`}
            >
              {isLast ? <CheckCircle2 className="h-3.5 w-3.5" /> : <Clock className="h-3 w-3" />}
            </span>
            <div className="rounded-civic border border-border bg-canvas/60 p-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <StatusBadge status={item.status} domain={domain} />
                  {domain === 'project' && typeof item.progress === 'number' && (
                    <span className="tabular-nums text-xs font-bold text-navy-900">{item.progress}%</span>
                  )}
                </div>
                <time className="text-xs text-ink-secondary">{formatDateTime(item.updatedAt)}</time>
              </div>
              <p className="mt-2 text-sm text-ink-primary">{item.note}</p>
              <p className="mt-1.5 text-xs text-ink-secondary">Updated by {item.updatedByName}</p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
