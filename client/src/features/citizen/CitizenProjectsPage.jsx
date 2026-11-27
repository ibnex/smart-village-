import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { CitizenLayout } from '../../components/layout/CitizenLayout';
import { EmptyState, ErrorState, PageHeader, SkeletonCard } from '../../components/ui/States';
import { Card } from '../../components/ui/Card';
import { Input, Select } from '../../components/ui/Input';
import { StatusBadge } from '../../components/ui/Badge';
import {
  PROJECT_STATUSES,
  formatCurrencyINR,
  formatDate,
  getProjectCategoryLabel,
  getProjectStatusLabel
} from '../../lib/constants';
import { api, getApiErrorMessage } from '../../lib/api';

export function CitizenProjectsPage() {
  const { t } = useTranslation();
  const [statusFilter, setStatusFilter] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['projects', 'citizen', statusFilter, searchQuery.trim()],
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
    <CitizenLayout>
      <PageHeader
        eyebrow="Public Works"
        title="Village Development Projects"
        description="Read-only transparency tracker for development initiatives led by your Village Officer."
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
          <option value="">All project statuses</option>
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
        <EmptyState title="No projects found" description="There are no village development projects matching this status." />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {projects.map((project) => (
            <Link key={project.id} to={`/citizen/projects/${project.id}`} className="block">
              <Card className="h-full transition hover:border-navy-700" padding="p-5">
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
                    <span className="text-ink-secondary">Completion Progress</span>
                    <span className="tabular-nums font-bold text-navy-900">{project.progress}%</span>
                  </div>
                  <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-subtle">
                    <div className="h-full rounded-full bg-civicGreen-700" style={{ width: `${project.progress}%` }} />
                  </div>
                </div>
                <dl className="mt-4 grid grid-cols-2 gap-2 border-t border-border pt-3 text-xs">
                  <div>
                    <dt className="text-ink-muted">Sanctioned Budget</dt>
                    <dd className="tabular-nums font-semibold text-ink-primary">{formatCurrencyINR(project.budget)}</dd>
                  </div>
                  <div>
                    <dt className="text-ink-muted">Expected End</dt>
                    <dd className="font-semibold text-ink-primary">{formatDate(project.expectedEndDate)}</dd>
                  </div>
                </dl>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </CitizenLayout>
  );
}
