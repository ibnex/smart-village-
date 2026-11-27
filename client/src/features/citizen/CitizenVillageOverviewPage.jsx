import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { BadgeCheck, BarChart3, FolderKanban, Hospital, MapPin } from 'lucide-react';
import { CitizenLayout } from '../../components/layout/CitizenLayout';
import { ErrorState, PageHeader, SkeletonCard } from '../../components/ui/States';
import { Card, CardHeader } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { api, getApiErrorMessage } from '../../lib/api';

export function CitizenVillageOverviewPage() {
  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['village', 'overview'],
    queryFn: async () => (await api.get('/village/overview')).data.data
  });

  if (isLoading) return <CitizenLayout><SkeletonCard lines={6} /></CitizenLayout>;
  if (isError) return <CitizenLayout><ErrorState message={getApiErrorMessage(error)} onRetry={refetch} /></CitizenLayout>;

  const { village, assignedOfficer, statistics } = data;
  const households = statistics.fields.totalHouseholds.currentValue;

  return (
    <CitizenLayout>
      <PageHeader
        eyebrow="Village Profile"
        title={`${village.village_name} Overview`}
        description="Official Local Government Directory (LGD) administrative hierarchy and civic summary."
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <CardHeader title="Official Administrative Hierarchy" subtitle="Sourced from LGD, Government of India" />
          <dl className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
            {[
              ['Village Name', village.village_name],
              ['Official LGD Village Code', village.village_code],
              ['Taluk / Sub-district', `${village.subdistrict_name} (Code ${village.subdistrict_code})`],
              ['District', `${village.district_name} (Code ${village.district_code})`],
              ['State / UT', `${village.state_name} (Code ${village.state_code})`],
              ['Total Households', typeof households === 'number' ? households.toLocaleString('en-IN') : 'Not yet recorded']
            ].map(([label, val]) => (
              <div key={label} className="rounded-civic border border-border bg-canvas/60 p-3.5">
                <dt className="text-xs font-medium text-ink-secondary">{label}</dt>
                <dd className="mt-1 font-display text-sm font-bold text-navy-900">{val}</dd>
              </div>
            ))}
          </dl>
        </Card>

        <div className="space-y-5 lg:col-span-5">
          <Card>
            <CardHeader title="Assigned Village Officer" />
            {assignedOfficer ? (
              <div className="mt-4 flex items-start gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-civic bg-civicGreen-50 text-civicGreen-700">
                  <BadgeCheck className="h-5 w-5" />
                </div>
                <div>
                  <p className="font-display text-sm font-bold text-navy-900">{assignedOfficer.name}</p>
                  <p className="text-xs font-medium text-civicGreen-700">Approved Village Officer</p>
                  <p className="mt-1 text-xs text-ink-secondary">
                    Assigned to manage complaints, projects, and audited statistics for {village.village_name}.
                  </p>
                </div>
              </div>
            ) : (
              <p className="mt-4 text-sm text-ink-secondary">
                No approved Village Officer is currently assigned to {village.village_name}.
              </p>
            )}
          </Card>

          <Card>
            <CardHeader title="Explore Village Sections" />
            <div className="mt-4 space-y-2.5">
              <Link to="/citizen/statistics" className="block"><Button variant="secondary" fullWidth className="justify-start"><BarChart3 className="h-4 w-4 text-navy-700" />Population Statistics</Button></Link>
              <Link to="/citizen/facilities" className="block"><Button variant="secondary" fullWidth className="justify-start"><Hospital className="h-4 w-4 text-civicGreen-700" />Schools & Hospitals</Button></Link>
              <Link to="/citizen/projects" className="block"><Button variant="secondary" fullWidth className="justify-start"><FolderKanban className="h-4 w-4 text-civicTeal-700" />Village Projects</Button></Link>
              <Link to="/citizen/complaints" className="block"><Button variant="secondary" fullWidth className="justify-start"><MapPin className="h-4 w-4 text-navy-700" />All Public Complaints</Button></Link>
            </div>
          </Card>
        </div>
      </div>
    </CitizenLayout>
  );
}
