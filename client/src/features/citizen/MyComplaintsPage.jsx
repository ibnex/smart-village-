import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { PlusCircle } from 'lucide-react';
import { CitizenLayout } from '../../components/layout/CitizenLayout';
import { EmptyState, ErrorState, PageHeader, SkeletonCard } from '../../components/ui/States';
import { Card } from '../../components/ui/Card';
import { Input } from '../../components/ui/Input';
import { Button } from '../../components/ui/Button';
import { StatusBadge, VisibilityBadge } from '../../components/ui/Badge';
import { formatDate, getCategoryLabel } from '../../lib/constants';
import { api, getApiErrorMessage } from '../../lib/api';

export function MyComplaintsPage() {
  const { t } = useTranslation();
  const [visibilityTab, setVisibilityTab] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['complaints', 'mine', visibilityTab, searchQuery.trim()],
    queryFn: async () =>
      (
        await api.get('/complaints/mine', {
          params: { visibility: visibilityTab, q: searchQuery.trim() || undefined }
        })
      ).data.data.complaints
  });

  const mine = data || [];
  const tabs = [
    { key: 'all', label: t('common.all') },
    { key: 'public', label: t('common.public') },
    { key: 'private', label: t('common.private') }
  ];

  return (
    <CitizenLayout>
      <PageHeader
        eyebrow="Personal Tracker"
        title={t('complaints.myTitle')}
        description={t('complaints.myDesc')}
        actions={
          <Link to="/citizen/complaints/new">
            <Button variant="green" size="sm">
              <PlusCircle className="h-4 w-4" />
              {t('nav.raiseComplaint')}
            </Button>
          </Link>
        }
      />

      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="inline-flex self-start rounded-civic border border-border bg-surface p-1">
          {tabs.map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setVisibilityTab(tab.key)}
              className={`min-h-[38px] rounded px-4 text-xs font-semibold transition ${
                visibilityTab === tab.key ? 'bg-navy-800 text-white' : 'text-ink-secondary hover:bg-subtle hover:text-ink-primary'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="w-full sm:max-w-xs">
          <Input
            type="search"
            placeholder={t('complaints.searchPlaceholder')}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
      </div>

      {isLoading ? (
        <SkeletonCard lines={4} />
      ) : isError ? (
        <ErrorState message={getApiErrorMessage(error)} onRetry={refetch} />
      ) : mine.length === 0 ? (
        <EmptyState
          title="No complaints in this view"
          description="You haven’t submitted any complaints under this filter yet."
          action={<Link to="/citizen/complaints/new"><Button variant="green">{t('nav.raiseComplaint')}</Button></Link>}
        />
      ) : (
        <div className="space-y-3.5">
          {mine.map((complaint) => (
            <Link key={complaint.id} to={`/citizen/complaints/${complaint.id}`} className="block">
              <Card className="transition hover:border-navy-700" padding="p-5">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-semibold text-civicTeal-700">{complaint.complaintNumber}</span>
                      <VisibilityBadge visibility={complaint.visibility} />
                    </div>
                    <h2 className="mt-1 font-display text-base font-bold text-navy-900">
                      {getCategoryLabel(complaint.category, complaint.otherCategoryText)}
                    </h2>
                  </div>
                  <StatusBadge status={complaint.status} domain="complaint" />
                </div>
                <p className="mt-2 text-sm leading-relaxed text-ink-secondary">{complaint.description}</p>
                <div className="mt-4 flex items-center justify-between border-t border-border pt-3 text-xs text-ink-muted">
                  <span>Submitted {formatDate(complaint.createdAt)}</span>
                  <span className="font-semibold text-navy-700">View timeline →</span>
                </div>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </CitizenLayout>
  );
}
