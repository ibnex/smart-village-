import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, History } from 'lucide-react';
import { OfficerLayout } from '../../components/layout/OfficerLayout';
import { EmptyState, ErrorState, PageHeader, SkeletonCard } from '../../components/ui/States';
import { Card } from '../../components/ui/Card';
import { formatDateTime, getStatFieldLabel } from '../../lib/constants';
import { api, getApiErrorMessage } from '../../lib/api';

const fmt = (v) => (typeof v === 'number' ? v.toLocaleString('en-IN') : 'None');

export function OfficerCorrectionHistoryPage() {
  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['village', 'statistics', 'corrections'],
    queryFn: async () => (await api.get('/village/statistics/corrections')).data.data.corrections
  });

  const list = data || [];

  return (
    <OfficerLayout>
      <Link to="/officer/statistics" className="mb-4 inline-flex items-center gap-1.5 text-xs font-semibold text-ink-secondary hover:text-navy-900">
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to Village Statistics
      </Link>

      <PageHeader
        eyebrow="Audit Log"
        title="Statistics Correction History"
        description="Immutable record of all officer-submitted adjustments over the original baseline dataset."
      />

      {isLoading ? (
        <SkeletonCard lines={4} />
      ) : isError ? (
        <ErrorState message={getApiErrorMessage(error)} onRetry={refetch} />
      ) : list.length === 0 ? (
        <EmptyState icon={History} title="No corrections recorded yet" description="All village statistics currently reflect the baseline record." />
      ) : (
        <div className="space-y-3">
          {list.map((entry) => (
            <Card key={entry.id} padding="p-4 sm:p-5">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h2 className="font-display text-base font-bold text-navy-900">{getStatFieldLabel(entry.fieldName)}</h2>
                  <p className="mt-0.5 text-xs text-ink-secondary">
                    Updated by {entry.updatedByName} · {formatDateTime(entry.updatedAt)}
                  </p>
                </div>
                <div className="flex items-center gap-2 text-xs">
                  <span className="rounded bg-subtle px-2.5 py-1 font-medium text-ink-secondary">
                    Original: {fmt(entry.originalValue)}
                  </span>
                  <span className="rounded bg-civicGreen-50 px-2.5 py-1 font-bold text-civicGreen-700">
                    New: {fmt(entry.correctedValue)}
                  </span>
                </div>
              </div>
              <p className="mt-3 rounded-civic border border-border bg-canvas px-3.5 py-2.5 text-sm text-ink-primary">
                <span className="font-semibold text-ink-secondary">Reason: </span>
                {entry.correctionReason}
              </p>
            </Card>
          ))}
        </div>
      )}
    </OfficerLayout>
  );
}
