import { Link, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft } from 'lucide-react';
import { CitizenLayout } from '../../components/layout/CitizenLayout';
import { Card, CardHeader } from '../../components/ui/Card';
import { StatusBadge } from '../../components/ui/Badge';
import { ErrorState, SkeletonCard } from '../../components/ui/States';
import { StatusTimeline } from '../../components/domain/StatusTimeline';
import { formatCurrencyINR, formatDate, getProjectCategoryLabel } from '../../lib/constants';
import { api, getApiErrorMessage } from '../../lib/api';

export function CitizenProjectDetailPage() {
  const { id } = useParams();

  const { data: project, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['projects', 'detail', id],
    queryFn: async () => (await api.get(`/projects/${id}`)).data.data.project
  });

  if (isLoading) return <CitizenLayout><SkeletonCard lines={6} /></CitizenLayout>;
  if (isError || !project) {
    return (
      <CitizenLayout>
        <ErrorState title="Project not found" message={getApiErrorMessage(error)} onRetry={refetch} />
      </CitizenLayout>
    );
  }

  return (
    <CitizenLayout>
      <Link to="/citizen/projects" className="mb-4 inline-flex items-center gap-1.5 text-xs font-semibold text-ink-secondary hover:text-navy-900">
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to Village Projects
      </Link>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border pb-4">
            <div>
              <p className="text-xs font-semibold text-civicTeal-700">{getProjectCategoryLabel(project.category)}</p>
              <h1 className="mt-1 font-display text-xl font-bold text-navy-900">{project.projectName}</h1>
              <p className="mt-1 text-xs text-ink-secondary">Managed by {project.officerName}</p>
            </div>
            <StatusBadge status={project.status} domain="project" />
          </div>

          <div className="mt-4">
            <div className="flex items-center justify-between text-xs font-semibold">
              <span className="text-ink-secondary">Overall Progress</span>
              <span className="tabular-nums text-navy-900">{project.progress}%</span>
            </div>
            <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-subtle">
              <div className="h-full rounded-full bg-civicGreen-700" style={{ width: `${project.progress}%` }} />
            </div>
          </div>

          <p className="mt-5 text-sm leading-relaxed text-ink-primary">{project.description}</p>

          <dl className="mt-5 grid grid-cols-1 gap-3 border-t border-border pt-4 sm:grid-cols-3">
            <div className="rounded-civic border border-border bg-canvas p-3">
              <dt className="text-xs text-ink-secondary">Budget</dt>
              <dd className="tabular-nums mt-0.5 font-display text-sm font-bold text-navy-900">{formatCurrencyINR(project.budget)}</dd>
            </div>
            <div className="rounded-civic border border-border bg-canvas p-3">
              <dt className="text-xs text-ink-secondary">Start Date</dt>
              <dd className="mt-0.5 font-display text-sm font-bold text-navy-900">{formatDate(project.startDate)}</dd>
            </div>
            <div className="rounded-civic border border-border bg-canvas p-3">
              <dt className="text-xs text-ink-secondary">Expected End</dt>
              <dd className="mt-0.5 font-display text-sm font-bold text-navy-900">{formatDate(project.expectedEndDate)}</dd>
            </div>
          </dl>
        </Card>

        <Card className="lg:col-span-5">
          <CardHeader title="Progress History" subtitle="Timestamped milestone updates" />
          <div className="mt-5">
            <StatusTimeline entries={project.progressHistory} domain="project" />
          </div>
        </Card>
      </div>
    </CitizenLayout>
  );
}
