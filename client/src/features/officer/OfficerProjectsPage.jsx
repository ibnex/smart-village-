import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { FolderPlus, Pencil, TrendingUp } from 'lucide-react';
import { OfficerLayout } from '../../components/layout/OfficerLayout';
import { EmptyState, ErrorState, PageHeader, SkeletonCard } from '../../components/ui/States';
import { Card } from '../../components/ui/Card';
import { Input, Select } from '../../components/ui/Input';
import { Button } from '../../components/ui/Button';
import { StatusBadge } from '../../components/ui/Badge';
import { PROJECT_STATUSES, formatCurrencyINR, formatDate, getProjectCategoryLabel, getProjectStatusLabel } from '../../lib/constants';
import { api, getApiErrorMessage } from '../../lib/api';

export function OfficerProjectsPage() {
  const { t } = useTranslation();
  const [statusFilter, setStatusFilter] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['projects', 'officer', statusFilter, searchQuery.trim()],
    queryFn: async () =>
      (
        await api.get('/projects', {
          params: {
            status: statusFilter || undefined,
            q: searchQuery.trim() || undefined
          }
        })
      ).data.data.projects
  });

  const projects = data || [];

  return (
    <OfficerLayout>
      <PageHeader
        eyebrow="Development Works"
        title="Manage Projects"
        description="Create, edit, and publish milestone progress for development initiatives in your village."
        actions={
          <Link to="/officer/projects/new">
            <Button variant="green" size="sm">
              <FolderPlus className="h-4 w-4" />
              Create Project
            </Button>
          </Link>
        }
      />

      <div className="mb-5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:max-w-2xl">
        <Input
          label={t('complaints.searchProjectsLabel')}
          type="search"
          placeholder={t('complaints.searchProjectsPlaceholder')}
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
        />
        <Select label="Filter by Status" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="">All statuses</option>
          {PROJECT_STATUSES.map((s) => (
            <option key={s.value} value={s.value}>{getProjectStatusLabel(s.value)}</option>
          ))}
        </Select>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2"><SkeletonCard /><SkeletonCard /></div>
      ) : isError ? (
        <ErrorState message={getApiErrorMessage(error)} onRetry={refetch} />
      ) : projects.length === 0 ? (
        <EmptyState
          title="No projects in this filter"
          description="Create a village development project to track progress transparently for citizens."
          action={<Link to="/officer/projects/new"><Button variant="green">Create First Project</Button></Link>}
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {projects.map((project) => (
            <Card key={project.id} padding="p-5" className="flex flex-col justify-between">
              <div>
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="text-xs font-semibold text-civicTeal-700">{getProjectCategoryLabel(project.category)}</p>
                    <h2 className="mt-0.5 font-display text-base font-bold text-navy-900">{project.projectName}</h2>
                  </div>
                  <StatusBadge status={project.status} domain="project" />
                </div>
                <p className="mt-2 line-clamp-2 text-sm text-ink-secondary">{project.description}</p>
                <div className="mt-4">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-ink-secondary">Progress</span>
                    <span className="tabular-nums font-bold text-navy-900">{project.progress}%</span>
                  </div>
                  <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-subtle">
                    <div className="h-full rounded-full bg-civicGreen-700" style={{ width: `${project.progress}%` }} />
                  </div>
                </div>
                <dl className="mt-3 grid grid-cols-2 gap-2 text-xs text-ink-secondary">
                  <div>Budget: {formatCurrencyINR(project.budget)}</div>
                  <div className="text-right">End: {formatDate(project.expectedEndDate)}</div>
                </dl>
              </div>
              <div className="mt-4 flex flex-wrap gap-2 border-t border-border pt-3.5">
                <Link to={`/officer/projects/${project.id}`} className="flex-1">
                  <Button size="sm" variant="primary" fullWidth>
                    <TrendingUp className="h-3.5 w-3.5" />
                    Update Progress
                  </Button>
                </Link>
                <Link to={`/officer/projects/${project.id}/edit`}>
                  <Button size="sm" variant="secondary">
                    <Pencil className="h-3.5 w-3.5" />
                    Edit
                  </Button>
                </Link>
              </div>
            </Card>
          ))}
        </div>
      )}
    </OfficerLayout>
  );
}
