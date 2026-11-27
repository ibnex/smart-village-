import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AlertTriangle, CheckCircle2, Eye, XCircle } from 'lucide-react';
import { AdminLayout } from '../../components/layout/AdminLayout';
import { EmptyState, ErrorState, PageHeader, SkeletonCard } from '../../components/ui/States';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { StatusBadge } from '../../components/ui/Badge';
import { Textarea } from '../../components/ui/Input';
import { Modal } from '../../components/ui/Modal';
import { formatDateTime } from '../../lib/constants';
import { api, getApiErrorMessage } from '../../lib/api';

const TABS = [
  { key: 'pending', label: 'Pending Review' },
  { key: 'approved', label: 'Approved' },
  { key: 'rejected', label: 'Rejected' }
];

export function AdminOfficerRequestsPage() {
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState('pending');
  const [selectedReq, setSelectedReq] = useState(null);
  const [actionMode, setActionMode] = useState(null);
  const [rejectReason, setRejectReason] = useState('');
  const [feedbackError, setFeedbackError] = useState('');

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['admin', 'officer-requests', activeTab],
    queryFn: async () =>
      (await api.get('/admin/officer-requests', { params: { status: activeTab } })).data.data.requests
  });

  const approveMutation = useMutation({
    mutationFn: async (id) => (await api.post(`/admin/officer-requests/${id}/approve`)).data,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'officer-requests'] });
      setActionMode(null);
      setSelectedReq(null);
      setFeedbackError('');
    },
    onError: (err) => setFeedbackError(getApiErrorMessage(err, 'Unable to approve application.'))
  });

  const rejectMutation = useMutation({
    mutationFn: async ({ id, rejectionReason }) =>
      (await api.post(`/admin/officer-requests/${id}/reject`, { rejectionReason })).data,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'officer-requests'] });
      setActionMode(null);
      setSelectedReq(null);
      setFeedbackError('');
    },
    onError: (err) => setFeedbackError(getApiErrorMessage(err, 'Unable to reject application.'))
  });

  const requests = data || [];

  const openAction = (req, mode) => {
    setSelectedReq(req);
    setActionMode(mode);
    setRejectReason('');
    setFeedbackError('');
  };

  const handleConfirmAction = () => {
    if (!selectedReq || !actionMode) return;
    if (actionMode === 'approve') {
      approveMutation.mutate(selectedReq.id);
    } else {
      if (rejectReason.trim().length < 6) {
        setFeedbackError('Provide a clear rejection reason (at least 6 characters).');
        return;
      }
      rejectMutation.mutate({ id: selectedReq.id, rejectionReason: rejectReason.trim() });
    }
  };

  return (
    <AdminLayout>
      <PageHeader
        eyebrow="Officer Onboarding"
        title="Village Officer Registration Requests"
        description="Verify and approve or reject Village Officer applications. Strictly one approved officer is allowed per village."
      />

      <div className="mb-5 inline-flex flex-wrap gap-1 rounded-civic border border-border bg-surface p-1">
        {TABS.map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setActiveTab(tab.key)}
            className={`min-h-[38px] rounded px-3.5 text-xs font-semibold transition ${
              activeTab === tab.key ? 'bg-navy-900 text-white' : 'text-ink-secondary hover:bg-subtle hover:text-ink-primary'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {isLoading ? (
        <SkeletonCard lines={4} />
      ) : isError ? (
        <ErrorState message={getApiErrorMessage(error)} onRetry={refetch} />
      ) : requests.length === 0 ? (
        <EmptyState title={`No ${activeTab} applications`} description="Officer applications in this state will appear here." />
      ) : (
        <div className="space-y-3.5">
          {requests.map((req) => {
            const loc = req.requestedVillage;
            const conflictOfficer = req.existingApprovedOfficer;

            return (
              <Card key={req.id} padding="p-5">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="font-display text-base font-bold text-navy-900">{req.name}</h2>
                      <StatusBadge status={req.accountStatus} domain="officer" />
                    </div>
                    <p className="tabular-nums mt-0.5 text-xs text-ink-secondary">
                      Mobile: {req.phone} · Applied {formatDateTime(req.createdAt)}
                    </p>
                    <p className="mt-2 text-sm text-ink-primary">
                      Requested Village:{' '}
                      <strong>
                        {loc ? `${loc.village_name} (LGD ${loc.village_code})` : `LGD ${req.requestedVillageId}`}
                      </strong>
                      {loc ? ` — ${loc.subdistrict_name}, ${loc.district_name}, ${loc.state_name}` : ''}
                    </p>

                    {req.accountStatus === 'pending' && conflictOfficer && (
                      <div className="mt-2.5 inline-flex items-center gap-1.5 rounded-civic border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-medium text-amber-900">
                        <AlertTriangle className="h-4 w-4 shrink-0 text-amber-700" />
                        Village already has an approved officer ({conflictOfficer.name}). Approval is blocked.
                      </div>
                    )}

                    {req.accountStatus === 'rejected' && req.rejectionReason && (
                      <p className="mt-2 text-xs text-red-700">Rejection reason: {req.rejectionReason}</p>
                    )}
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <Button size="sm" variant="secondary" onClick={() => { setSelectedReq(req); setActionMode(null); }}>
                      <Eye className="h-3.5 w-3.5" />
                      Details
                    </Button>
                    {req.accountStatus === 'pending' && (
                      <>
                        <Button size="sm" variant="green" disabled={Boolean(conflictOfficer)} onClick={() => openAction(req, 'approve')}>
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Approve
                        </Button>
                        <Button size="sm" variant="danger" onClick={() => openAction(req, 'reject')}>
                          <XCircle className="h-3.5 w-3.5" />
                          Reject
                        </Button>
                      </>
                    )}
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <Modal
        open={Boolean(selectedReq)}
        onClose={() => { setSelectedReq(null); setActionMode(null); setFeedbackError(''); }}
        title={
          actionMode === 'approve'
            ? 'Confirm Officer Approval'
            : actionMode === 'reject'
              ? 'Confirm Officer Rejection'
              : 'Officer Application Details'
        }
        subtitle={selectedReq ? `${selectedReq.name} · ${selectedReq.phone}` : ''}
        footer={
          actionMode ? (
            <>
              <Button variant="secondary" onClick={() => setActionMode(null)}>Cancel</Button>
              <Button
                variant={actionMode === 'approve' ? 'green' : 'danger'}
                onClick={handleConfirmAction}
                disabled={approveMutation.isPending || rejectMutation.isPending}
              >
                {approveMutation.isPending || rejectMutation.isPending
                  ? 'Processing...'
                  : actionMode === 'approve'
                    ? 'Confirm Approval'
                    : 'Confirm Rejection'}
              </Button>
            </>
          ) : (
            <Button variant="secondary" onClick={() => setSelectedReq(null)}>Close</Button>
          )
        }
      >
        {selectedReq && (
          <div className="space-y-4">
            <dl className="grid grid-cols-1 gap-3 rounded-civic border border-border bg-canvas p-4 text-xs sm:grid-cols-2">
              <div>
                <dt className="text-ink-secondary">Applicant Name</dt>
                <dd className="mt-0.5 font-semibold text-navy-900">{selectedReq.name}</dd>
              </div>
              <div>
                <dt className="text-ink-secondary">Mobile Number</dt>
                <dd className="tabular-nums mt-0.5 font-semibold text-navy-900">{selectedReq.phone}</dd>
              </div>
              <div>
                <dt className="text-ink-secondary">Requested Village</dt>
                <dd className="mt-0.5 font-semibold text-navy-900">
                  {selectedReq.requestedVillage
                    ? `${selectedReq.requestedVillage.village_name} (LGD ${selectedReq.requestedVillage.village_code})`
                    : selectedReq.requestedVillageId}
                </dd>
              </div>
              <div>
                <dt className="text-ink-secondary">Hierarchy</dt>
                <dd className="mt-0.5 font-semibold text-navy-900">
                  {selectedReq.requestedVillage
                    ? `${selectedReq.requestedVillage.subdistrict_name}, ${selectedReq.requestedVillage.district_name}, ${selectedReq.requestedVillage.state_name}`
                    : '—'}
                </dd>
              </div>
            </dl>

            {actionMode === 'approve' && (
              <p className="text-sm text-ink-secondary">
                Approving grants <strong>{selectedReq.name}</strong> exclusive Village Officer access for this village.
              </p>
            )}

            {actionMode === 'reject' && (
              <Textarea
                label="Rejection Reason"
                placeholder="Provide a clear reason so the applicant can correct their village and reapply."
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
              />
            )}

            {feedbackError && (
              <div className="rounded-civic border border-red-200 bg-red-50 p-3 text-xs font-medium text-red-800">
                {feedbackError}
              </div>
            )}
          </div>
        )}
      </Modal>
    </AdminLayout>
  );
}
