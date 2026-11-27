import { useQuery } from '@tanstack/react-query';
import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Info } from 'lucide-react';
import { CitizenLayout } from '../../components/layout/CitizenLayout';
import { EmptyState, ErrorState, PageHeader, SkeletonCard } from '../../components/ui/States';
import { Card, CardHeader } from '../../components/ui/Card';
import { api, getApiErrorMessage } from '../../lib/api';

const fmt = (v) => (typeof v === 'number' ? v.toLocaleString('en-IN') : 'Not recorded');

export function CitizenStatisticsPage() {
  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['village', 'statistics'],
    queryFn: async () => (await api.get('/village/statistics')).data.data
  });

  if (isLoading) return <CitizenLayout><SkeletonCard lines={6} /></CitizenLayout>;
  if (isError) return <CitizenLayout><ErrorState message={getApiErrorMessage(error)} onRetry={refetch} /></CitizenLayout>;

  const { village, statistics } = data;
  const f = statistics.fields;
  const hasGenderData = typeof f.malePopulation.currentValue === 'number' && typeof f.femalePopulation.currentValue === 'number';
  const chartData = hasGenderData
    ? [
        { name: 'Male Population', value: f.malePopulation.currentValue, color: '#0F2942' },
        { name: 'Female Population', value: f.femalePopulation.currentValue, color: '#1F6E7A' }
      ]
    : [];

  return (
    <CitizenLayout>
      <PageHeader
        eyebrow={`${village.village_name} · Demographics`}
        title="Population Statistics"
        description="Verified village demographic records with officer corrections clearly distinguished from baseline Excel figures."
      />

      {!statistics.hasAnyData ? (
        <EmptyState
          title="Statistics not yet imported for this village"
          description="Official baseline statistics have not been uploaded for this LGD village yet. Once imported or recorded by your Village Officer, verified figures will appear here."
        />
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            {[
              { label: 'Total Population', item: f.totalPopulation },
              { label: 'Total Households', item: f.totalHouseholds },
              { label: 'Male Population', item: f.malePopulation },
              { label: 'Female Population', item: f.femalePopulation }
            ].map(({ label, item }) => (
              <Card key={label} padding="p-4">
                <p className="text-xs font-medium text-ink-secondary">{label}</p>
                <p className="tabular-nums mt-2 font-display text-2xl font-extrabold text-navy-900">
                  {fmt(item.currentValue)}
                </p>
                {item.isCorrected ? (
                  <p className="mt-1 text-[11px] font-medium text-civicTeal-700">
                    Updated by Officer (Original: {fmt(item.originalValue)})
                  </p>
                ) : (
                  <p className="mt-1 text-[11px] text-ink-muted">Baseline record</p>
                )}
              </Card>
            ))}
          </div>

          <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
            {hasGenderData && (
              <Card className="lg:col-span-7">
                <CardHeader title="Gender Composition" subtitle="Male and female residents in this village" />
                <div className="mt-5 h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={chartData} margin={{ top: 10, right: 16, left: 0, bottom: 8 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#DDD8CE" />
                      <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#4E5D6C' }} />
                      <YAxis tick={{ fontSize: 12, fill: '#4E5D6C' }} />
                      <Tooltip formatter={(value) => [Number(value).toLocaleString('en-IN'), 'Residents']} />
                      <Bar dataKey="value" radius={[6, 6, 0, 0]} maxBarSize={72}>
                        {chartData.map((entry) => (
                          <Cell key={entry.name} fill={entry.color} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </Card>
            )}

            <Card className={hasGenderData ? 'lg:col-span-5' : 'lg:col-span-12'}>
              <CardHeader title="Derived Demographic Indicators" />
              <dl className="mt-4 space-y-3.5">
                <div className="rounded-civic border border-border bg-canvas/60 p-4">
                  <dt className="text-xs font-medium text-ink-secondary">Average Household Size</dt>
                  <dd className="tabular-nums mt-1 font-display text-xl font-bold text-navy-900">
                    {statistics.derived.averageHouseholdSize ?? '—'} {statistics.derived.averageHouseholdSize ? 'persons / household' : ''}
                  </dd>
                </div>
                <div className="rounded-civic border border-border bg-canvas/60 p-4">
                  <dt className="text-xs font-medium text-ink-secondary">Sex Ratio</dt>
                  <dd className="tabular-nums mt-1 font-display text-xl font-bold text-navy-900">
                    {statistics.derived.sexRatio ?? '—'} {statistics.derived.sexRatio ? 'females per 1,000 males' : ''}
                  </dd>
                </div>
              </dl>
              <div className="mt-4 flex items-start gap-2 rounded-civic border border-border bg-canvas p-3 text-xs text-ink-secondary">
                <Info className="mt-0.5 h-4 w-4 shrink-0 text-civicTeal-700" />
                <p>Original baseline values are never overwritten. Officer adjustments are logged separately with mandatory reasons.</p>
              </div>
            </Card>
          </div>
        </>
      )}
    </CitizenLayout>
  );
}
