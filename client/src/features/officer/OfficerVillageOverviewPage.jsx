import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { BarChart3, ClipboardList, FolderKanban, History } from 'lucide-react';
import { OfficerLayout } from '../../components/layout/OfficerLayout';
import { ErrorState, PageHeader, SkeletonCard } from '../../components/ui/States';
import { Card, CardHeader } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { api, getApiErrorMessage } from '../../lib/api';

const fmt = (v) => (typeof v === 'number' ? v.toLocaleString('en-IN') : 'Not recorded');

export function OfficerVillageOverviewPage() {
  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['village', 'overview'],
    queryFn: async () => (await api.get('/village/overview')).data.data
  });

  if (isLoading) return <OfficerLayout><SkeletonCard lines={6} /></OfficerLayout>;
  if (isError) return <OfficerLayout><ErrorState message={getApiErrorMessage(error)} onRetry={refetch} /></OfficerLayout>;

  const { village, statistics } = data;
  const f = statistics.fields;

  return (
    <OfficerLayout>
      <PageHeader
        eyebrow="Assigned Jurisdiction"
        title={`${village.village_name} Overview`}
        description="Your officer account is strictly scoped to this official LGD village."
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <CardHeader title="Official LGD Jurisdiction Details" />
          <dl className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
            {[
              ['Village Name', village.village_name],
              ['LGD Village Code', village.village_code],
              ['Taluk / Sub-district', `${village.subdistrict_name} (${village.subdistrict_code})`],
              ['District', `${village.district_name} (${village.district_code})`],
              ['State / UT', `${village.state_name} (${village.state_code})`],
              ['Effective Population', fmt(f.totalPopulation.currentValue)],
              ['Schools', fmt(f.schoolsCount.currentValue)],
              ['Hospitals', fmt(f.hospitalsCount.currentValue)]
            ].map(([label, val]) => (
              <div key={label} className="rounded-civic border border-border bg-canvas/60 p-3.5">
                <dt className="text-xs text-ink-secondary">{label}</dt>
                <dd className="mt-0.5 font-display text-sm font-bold text-navy-900">{val}</dd>
              </div>
            ))}
          </dl>
        </Card>

        <Card className="lg:col-span-5">
          <CardHeader title="Administrative Modules" />
          <div className="mt-4 space-y-2.5">
            <Link to="/officer/complaints" className="block"><Button variant="secondary" fullWidth className="justify-start"><ClipboardList className="h-4 w-4 text-navy-700" />Manage Village Complaints</Button></Link>
            <Link to="/officer/projects" className="block"><Button variant="secondary" fullWidth className="justify-start"><FolderKanban className="h-4 w-4 text-civicGreen-700" />Manage Development Projects</Button></Link>
            <Link to="/officer/statistics" className="block"><Button variant="secondary" fullWidth className="justify-start"><BarChart3 className="h-4 w-4 text-civicTeal-700" />View & Correct Statistics</Button></Link>
            <Link to="/officer/statistics/history" className="block"><Button variant="secondary" fullWidth className="justify-start"><History className="h-4 w-4 text-navy-700" />Statistics Correction History</Button></Link>
          </div>
        </Card>
      </div>
    </OfficerLayout>
  );
}
