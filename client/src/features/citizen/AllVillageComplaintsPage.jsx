import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { PlusCircle, ShieldAlert } from 'lucide-react';
import { CitizenLayout } from '../../components/layout/CitizenLayout';
import { EmptyState, ErrorState, PageHeader, SkeletonCard } from '../../components/ui/States';
import { Card } from '../../components/ui/Card';
import { Input, Select } from '../../components/ui/Input';
import { Button } from '../../components/ui/Button';
import { StatusBadge } from '../../components/ui/Badge';
import {
  COMPLAINT_CATEGORIES,
  COMPLAINT_STATUSES,
  formatDate,
  getCategoryLabel,
  getComplaintStatusLabel
} from '../../lib/constants';
import { api, getApiErrorMessage } from '../../lib/api';

export function AllVillageComplaintsPage() {
  const { t } = useTranslation();
  const [statusFilter, setStatusFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['complaints', 'public', statusFilter, categoryFilter, searchQuery.trim()],
    queryFn: async () =>
      (
        await api.get('/complaints/public', {
          params: {
            status: statusFilter || undefined,
            category: categoryFilter || undefined,
            q: searchQuery.trim() || undefined
          }
        })
      ).data.data.complaints
  });

  const complaints = data || [];

  return (
    <CitizenLayout>
      <PageHeader
        eyebrow="Community Feed"
        title={t('complaints.allTitle')}
        description={t('complaints.allDesc')}
        actions={
          <Link to="/citizen/complaints/new">
            <Button variant="green" size="sm">
              <PlusCircle className="h-4 w-4" />
              {t('nav.raiseComplaint')}
            </Button>
          </Link>
        }
      />

      <div className="mb-5 flex items-center gap-2 rounded-civic border border-border bg-surface px-4 py-3 text-xs text-ink-secondary">
        <ShieldAlert className="h-4 w-4 shrink-0 text-civicTeal-700" />
        <span>Showing public village complaints only. Complainant identity is never exposed.</span>
      </div>

      <div className="mb-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <Input
          label={t('complaints.searchLabel')}
          type="search"
          placeholder={t('complaints.searchPlaceholder')}
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
        />
        <Select label={t('complaints.filterStatus')} value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="">{t('complaints.allStatuses')}</option>
          {COMPLAINT_STATUSES.map((s) => (
            <option key={s.value} value={s.value}>{getComplaintStatusLabel(s.value)}</option>
          ))}
        </Select>
        <Select label={t('complaints.filterCategory')} value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)}>
          <option value="">{t('complaints.allCategories')}</option>
          {COMPLAINT_CATEGORIES.map((c) => (
            <option key={c.value} value={c.value}>{getCategoryLabel(c.value)}</option>
          ))}
        </Select>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2"><SkeletonCard /><SkeletonCard /></div>
      ) : isError ? (
        <ErrorState message={getApiErrorMessage(error)} onRetry={refetch} />
      ) : complaints.length === 0 ? (
        <EmptyState
          title="No public complaints found"
          description="Try clearing your filters or raise a new complaint if there is an unresolved civic issue."
          action={
            <Button variant="secondary" onClick={() => { setStatusFilter(''); setCategoryFilter(''); setSearchQuery(''); }}>
              {t('common.resetFilters')}
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {complaints.map((complaint) => (
            <Link key={complaint.id} to={`/citizen/complaints/${complaint.id}`} className="block">
              <Card className="h-full transition hover:border-navy-700" padding="p-5">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="text-xs font-semibold text-civicTeal-700">{complaint.complaintNumber}</p>
                    <h2 className="mt-0.5 font-display text-base font-bold text-navy-900">
                      {getCategoryLabel(complaint.category, complaint.otherCategoryText)}
                    </h2>
                  </div>
                  <StatusBadge status={complaint.status} domain="complaint" />
                </div>
                <p className="mt-2.5 line-clamp-3 text-sm leading-relaxed text-ink-secondary">{complaint.description}</p>
                <div className="mt-4 flex items-center justify-between border-t border-border pt-3 text-xs text-ink-muted">
                  <span>Submitted {formatDate(complaint.createdAt)}</span>
                  <span className="font-semibold text-navy-700">{complaint.statusHistory?.length || 1} updates →</span>
                </div>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </CitizenLayout>
  );
}
