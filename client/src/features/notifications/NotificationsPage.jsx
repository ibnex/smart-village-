import { useNavigate } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Bell, CheckCheck } from 'lucide-react';
import { CitizenLayout } from '../../components/layout/CitizenLayout';
import { OfficerLayout } from '../../components/layout/OfficerLayout';
import { EmptyState, ErrorState, PageHeader, SkeletonCard } from '../../components/ui/States';
import { Button } from '../../components/ui/Button';
import { formatDateTime, getCategoryLabel, getComplaintStatusLabel } from '../../lib/constants';
import { api, getApiErrorMessage } from '../../lib/api';

export function NotificationsPage({ role = 'citizen' }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const Layout = role === 'officer' ? OfficerLayout : CitizenLayout;

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['notifications'],
    queryFn: async () => (await api.get('/notifications')).data.data
  });

  const markReadMutation = useMutation({
    mutationFn: async (id) => (await api.patch(`/notifications/${id}/read`)).data,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
      queryClient.invalidateQueries({ queryKey: ['notifications-unread-count'] });
    }
  });

  const markAllMutation = useMutation({
    mutationFn: async () => (await api.patch('/notifications/read-all')).data,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
      queryClient.invalidateQueries({ queryKey: ['notifications-unread-count'] });
    }
  });

  const list = data?.notifications || [];
  const unreadCount = data?.unreadCount || 0;

  const renderTitle = (item) => {
    const meta = item.metadata || {};
    return t(item.titleKey, {
      ...meta,
      status: meta.status ? getComplaintStatusLabel(meta.status) : ''
    });
  };

  const renderMessage = (item) => {
    const meta = item.metadata || {};
    return t(item.messageKey, {
      ...meta,
      category: meta.category ? getCategoryLabel(meta.category, meta.otherCategoryText) : '',
      visibility: meta.visibility ? t(`common.${meta.visibility}`, { defaultValue: meta.visibility }) : ''
    });
  };

  const handleOpen = (item) => {
    if (!item.isRead) markReadMutation.mutate(item.id);
    if (item.entityType === 'complaint' && item.type !== 'COMPLAINT_DELETED') {
      navigate(role === 'officer' ? `/officer/complaints/${item.entityId}` : `/citizen/complaints/${item.entityId}`);
    }
  };

  return (
    <Layout>
      <PageHeader
        eyebrow="Alerts & Updates"
        title={t('notifications.title')}
        description={
          role === 'officer'
            ? 'Real-time alerts when citizens submit new complaints in your assigned village.'
            : 'Status updates and officer notices regarding your own submitted complaints.'
        }
        actions={
          unreadCount > 0 && (
            <Button variant="secondary" size="sm" onClick={() => markAllMutation.mutate()} disabled={markAllMutation.isPending}>
              <CheckCheck className="h-4 w-4" />
              {t('common.markAllRead')} ({unreadCount})
            </Button>
          )
        }
      />

      {isLoading ? (
        <SkeletonCard lines={4} />
      ) : isError ? (
        <ErrorState message={getApiErrorMessage(error)} onRetry={refetch} />
      ) : list.length === 0 ? (
        <EmptyState
          icon={Bell}
          title="You’re all caught up"
          description="Persistent notifications will appear here and remain available across sessions."
        />
      ) : (
        <div className="space-y-3">
          {list.map((item) => (
            <div
              key={item.id}
              onClick={() => handleOpen(item)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => e.key === 'Enter' && handleOpen(item)}
              className={`cursor-pointer rounded-civic border p-4 transition ${
                item.isRead
                  ? 'border-border bg-surface hover:border-navy-600'
                  : 'border-civicTeal-700/40 bg-civicTeal-50/40 hover:border-civicTeal-700'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-2.5">
                  {!item.isRead && <span className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full bg-civicTeal-700" />}
                  <div>
                    <p className="font-display text-sm font-bold text-navy-900">{renderTitle(item)}</p>
                    <p className="mt-1 text-sm text-ink-secondary">{renderMessage(item)}</p>
                    <p className="mt-2 text-xs text-ink-muted">{formatDateTime(item.createdAt)}</p>
                  </div>
                </div>
                {!item.isRead && (
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={(e) => {
                      e.stopPropagation();
                      markReadMutation.mutate(item.id);
                    }}
                  >
                    {t('common.markRead')}
                  </Button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </Layout>
  );
}
