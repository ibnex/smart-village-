import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { OfficerLayout } from '../../components/layout/OfficerLayout';
import { EmptyState, ErrorState, PageHeader, SkeletonCard } from '../../components/ui/States';
import { Card } from '../../components/ui/Card';
import { Input, Select } from '../../components/ui/Input';
import { Button } from '../../components/ui/Button';
import { StatusBadge, VisibilityBadge } from '../../components/ui/Badge';
import {
  COMPLAINT_CATEGORIES,
  COMPLAINT_STATUSES,
  formatDate,
  getCategoryLabel,
  getComplaintStatusLabel
} from '../../lib/constants';
import { api, getApiErrorMessage } from '../../lib/api';

export function OfficerComplaintsPage() {
  const { t } = useTranslation();
  const [statusFilter, setStatusFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [visibilityFilter, setVisibilityFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['complaints', 'manage', statusFilter, categoryFilter, visibilityFilter, searchQuery.trim()],
    queryFn: async () =>
      (
        await api.get('/complaints/manage', {
          params: {
            status: statusFilter || undefined,
            category: categoryFilter || undefined,
            visibility: visibilityFilter,
            q: searchQuery.trim() || undefined
          }
        })
      ).data.data.complaints
  });

  const complaints = data || [];

  return (
    <OfficerLayout>
      <PageHeader
        eyebrow="Grievance Desk"
        title="Manage Village Complaints"
        description="View and act on all public and private complaints submitted within your assigned village."
      />

      <div className="mb-5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Input
          label={t('complaints.searchLabel')}
          type="search"
          placeholder={t('complaints.searchPlaceholder')}
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
        />
        <Select label="Status" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="">All statuses</option>
          {COMPLAINT_STATUSES.map((s) => (
            <option key={s.value} value={s.value}>{getComplaintStatusLabel(s.value)}</option>
          ))}
        </Select>
        <Select label="Category" value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)}>
          <option value="">All categories</option>
          {COMPLAINT_CATEGORIES.map((c) => (
            <option key={c.value} value={c.value}>{getCategoryLabel(c.value)}</option>
          ))}
        </Select>
        <Select label="Visibility" value={visibilityFilter} onChange={(e) => setVisibilityFilter(e.target.value)}>
          <option value="all">All (Public & Private)</option>
          <option value="public">Public only</option>
          <option value="private">Private only</option>
        </Select>
      </div>

      {isLoading ? (
        <SkeletonCard lines={5} />
      ) : isError ? (
        <ErrorState message={getApiErrorMessage(error)} onRetry={refetch} />
      ) : complaints.length === 0 ? (
        <EmptyState
          title="No complaints match these filters"
          description="Adjust your search keyword, status, category, or visibility filters."
          action={
            <Button variant="secondary" onClick={() => { setStatusFilter(''); setCategoryFilter(''); setVisibilityFilter('all'); setSearchQuery(''); }}>
              Clear Filters
            </Button>
          }
        />
      ) : (
        <>
          <div className="space-y-3 md:hidden">
            {complaints.map((c) => (
              <Link key={c.id} to={`/officer/complaints/${c.id}`} className="block">
                <Card padding="p-4" className="hover:border-navy-700">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-bold text-civicTeal-700">{c.complaintNumber}</span>
                    <StatusBadge status={c.status} domain="complaint" />
                  </div>
                  <h2 className="mt-1.5 font-display text-sm font-bold text-navy-900">
                    {getCategoryLabel(c.category, c.otherCategoryText)}
                  </h2>
                  {(c.areaLocality || c.nearbyLandmark) && (
                    <p className="mt-1 text-xs font-medium text-navy-700">
                      {[c.areaLocality, c.nearbyLandmark].filter(Boolean).join(' · ')}
                    </p>
                  )}
                  <p className="mt-1 line-clamp-2 text-xs text-ink-secondary">{c.description}</p>
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-2.5 text-xs">
                    <span className="font-medium text-ink-primary">{c.citizenName}</span>
                    <VisibilityBadge visibility={c.visibility} />
                  </div>
                </Card>
              </Link>
            ))}
          </div>

          <Card padding="p-0" className="hidden overflow-hidden md:block">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-border bg-subtle/70 text-xs font-semibold uppercase tracking-wider text-ink-secondary">
                  <tr>
                    <th className="px-4 py-3">Ticket & Category</th>
                    <th className="px-4 py-3">Citizen</th>
                    <th className="px-4 py-3">Visibility</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Submitted</th>
                    <th className="px-4 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {complaints.map((c) => (
                    <tr key={c.id} className="hover:bg-canvas/70">
                      <td className="px-4 py-3.5">
                        <p className="text-xs font-bold text-civicTeal-700">{c.complaintNumber}</p>
                        <p className="font-semibold text-navy-900">{getCategoryLabel(c.category, c.otherCategoryText)}</p>
                        {(c.areaLocality || c.nearbyLandmark) && (
                          <p className="mt-0.5 text-xs text-ink-secondary">
                            {[c.areaLocality, c.nearbyLandmark].filter(Boolean).join(' · ')}
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-3.5">
                        <p className="font-medium text-ink-primary">{c.citizenName}</p>
                        <p className="tabular-nums text-xs text-ink-secondary">{c.citizenPhone}</p>
                      </td>
                      <td className="px-4 py-3.5"><VisibilityBadge visibility={c.visibility} /></td>
                      <td className="px-4 py-3.5"><StatusBadge status={c.status} domain="complaint" /></td>
                      <td className="px-4 py-3.5 text-xs text-ink-secondary">{formatDate(c.createdAt)}</td>
                      <td className="px-4 py-3.5 text-right">
                        <Link to={`/officer/complaints/${c.id}`}>
                          <Button size="sm" variant="secondary">Inspect & Update</Button>
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </>
      )}
    </OfficerLayout>
  );
}
