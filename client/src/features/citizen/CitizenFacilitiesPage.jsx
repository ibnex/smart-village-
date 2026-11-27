import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Hospital, PlusCircle, School } from 'lucide-react';
import { CitizenLayout } from '../../components/layout/CitizenLayout';
import { ErrorState, PageHeader, SkeletonCard } from '../../components/ui/States';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { formatDate } from '../../lib/constants';
import { api, getApiErrorMessage } from '../../lib/api';

export function CitizenFacilitiesPage() {
  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['village', 'statistics'],
    queryFn: async () => (await api.get('/village/statistics')).data.data
  });

  if (isLoading) return <CitizenLayout><SkeletonCard lines={4} /></CitizenLayout>;
  if (isError) return <CitizenLayout><ErrorState message={getApiErrorMessage(error)} onRetry={refetch} /></CitizenLayout>;

  const { village, statistics } = data;
  const facilities = [
    {
      title: 'Schools & Educational Institutions',
      icon: School,
      accent: 'bg-navy-50 text-navy-900',
      item: statistics.fields.schoolsCount,
      desc: 'Total recorded primary, upper primary, and secondary schools serving residents of this village.'
    },
    {
      title: 'Hospitals & Healthcare Centres',
      icon: Hospital,
      accent: 'bg-civicGreen-50 text-civicGreen-700',
      item: statistics.fields.hospitalsCount,
      desc: 'Total recorded primary health sub-centres, clinics, and hospital facilities available locally.'
    }
  ];

  return (
    <CitizenLayout>
      <PageHeader
        eyebrow={`${village.village_name} · Public Infrastructure`}
        title="Village Facilities"
        description="Verified counts of healthcare and educational facilities in your village."
        actions={
          <Link to="/citizen/complaints/new">
            <Button variant="green" size="sm">
              <PlusCircle className="h-4 w-4" />
              Report Facility Issue
            </Button>
          </Link>
        }
      />

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        {facilities.map(({ title, icon: Icon, accent, item, desc }) => (
          <Card key={title} padding="p-6">
            <div className="flex items-start justify-between gap-4">
              <div className={`flex h-12 w-12 items-center justify-center rounded-civic ${accent}`}>
                <Icon className="h-6 w-6" />
              </div>
              <span className="tabular-nums font-display text-3xl font-extrabold text-navy-900">
                {item.currentValue ?? '—'}
              </span>
            </div>

            <h2 className="mt-4 font-display text-lg font-bold text-navy-900">{title}</h2>
            <p className="mt-1.5 text-sm leading-relaxed text-ink-secondary">{desc}</p>

            <div className="mt-5 rounded-civic border border-border bg-canvas px-3.5 py-2.5 text-xs text-ink-secondary">
              {item.isCorrected ? (
                <>
                  <p className="font-semibold text-civicTeal-700">
                    Corrected by Village Officer on {formatDate(item.lastUpdatedAt)}
                  </p>
                  <p className="mt-0.5">
                    Baseline value: {item.originalValue ?? 'None'} · Reason: {item.lastReason}
                  </p>
                </>
              ) : item.currentValue !== null ? (
                <p>Matches baseline village record ({item.originalValue}).</p>
              ) : (
                <p>No baseline count recorded for this village yet.</p>
              )}
            </div>
          </Card>
        ))}
      </div>
    </CitizenLayout>
  );
}
