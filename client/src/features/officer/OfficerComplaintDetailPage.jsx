import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, CheckCircle2, MapPin, Phone, Trash2, User } from 'lucide-react';
import { OfficerLayout } from '../../components/layout/OfficerLayout';
import { Card, CardHeader } from '../../components/ui/Card';
import { Select, Textarea } from '../../components/ui/Input';
import { Button } from '../../components/ui/Button';
import { StatusBadge, VisibilityBadge } from '../../components/ui/Badge';
import { Modal } from '../../components/ui/Modal';
import { ErrorState, SkeletonCard } from '../../components/ui/States';
import { StatusTimeline } from '../../components/domain/StatusTimeline';
import { COMPLAINT_STATUSES, formatDateTime, getCategoryLabel, getComplaintStatusLabel } from '../../lib/constants';
import { api, getApiErrorMessage } from '../../lib/api';

export function OfficerComplaintDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const { data: complaint, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['complaints', 'detail', id],
    queryFn: async () => (await api.get(`/complaints/${id}`)).data.data.complaint
  });

  const [nextStatus, setNextStatus] = useState('ASSIGNED_TO_OFFICER');
  const [progressNote, setProgressNote] = useState('');
  const [statusError, setStatusError] = useState('');
  const [statusSaved, setStatusSaved] = useState(false);

  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleteReason, setDeleteReason] = useState('');
  const [deleteError, setDeleteError] = useState('');

  useEffect(() => {
    if (complaint?.status) setNextStatus(complaint.status);
  }, [complaint?.status]);

  const statusMutation = useMutation({
    mutationFn: async (payload) => (await api.patch(`/complaints/${id}/status`, payload)).data,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['complaints'] });
      setProgressNote('');
      setStatusSaved(true);
      setTimeout(() => setStatusSaved(false), 3000);
    },
    onError: (err) => setStatusError(getApiErrorMessage(err, 'Failed to update complaint status.'))
  });

  const deleteMutation = useMutation({
    mutationFn: async (deletionReason) =>
      (await api.delete(`/complaints/${id}`, { data: { deletionReason } })).data,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['complaints'] });
      queryClient.invalidateQueries({ queryKey: ['village', 'overview'] });
      setDeleteOpen(false);
      navigate('/officer/complaints');
    },
    onError: (err) => setDeleteError(getApiErrorMessage(err, 'Unable to soft-delete complaint.'))
  });

  if (isLoading) return <OfficerLayout><SkeletonCard lines={6} /></OfficerLayout>;
  if (isError || !complaint) {
    return (
      <OfficerLayout>
        <ErrorState title="Complaint not found" message={getApiErrorMessage(error)} onRetry={refetch} />
      </OfficerLayout>
    );
  }

  const handleUpdateStatus = (e) => {
    e.preventDefault();
    if (progressNote.trim().length < 5) {
      setStatusError('Enter a clear progress description (at least 5 characters).');
      return;
    }
    setStatusError('');
    statusMutation.mutate({ status: nextStatus, note: progressNote.trim() });
  };

  const handleConfirmSoftDelete = () => {
    if (deleteReason.trim().length < 8) {
      setDeleteError('A mandatory deletion reason (at least 8 characters) is required.');
      return;
    }
    setDeleteError('');
    deleteMutation.mutate(deleteReason.trim());
  };

  return (
    <OfficerLayout>
      <Link to="/officer/complaints" className="mb-4 inline-flex items-center gap-1.5 text-xs font-semibold text-ink-secondary hover:text-navy-900">
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to Manage Complaints
      </Link>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-7">
          <Card>
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border pb-4">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-bold text-civicTeal-700">{complaint.complaintNumber}</span>
                  <VisibilityBadge visibility={complaint.visibility} />
                </div>
                <h1 className="mt-1 font-display text-xl font-bold text-navy-900">
                  {getCategoryLabel(complaint.category, complaint.otherCategoryText)}
                </h1>
                <p className="mt-1 text-xs text-ink-secondary">Submitted {formatDateTime(complaint.createdAt)}</p>
              </div>
              <StatusBadge status={complaint.status} domain="complaint" />
            </div>

            <div className="mt-4 grid grid-cols-1 gap-3 rounded-civic border border-border bg-canvas p-3.5 sm:grid-cols-2">
              <div className="flex items-center gap-2.5 text-xs">
                <User className="h-4 w-4 text-navy-700" />
                <div>
                  <p className="text-ink-secondary">Complainant</p>
                  <p className="font-semibold text-navy-900">{complaint.citizenName}</p>
                </div>
              </div>
              <div className="flex items-center gap-2.5 text-xs">
                <Phone className="h-4 w-4 text-navy-700" />
                <div>
                  <p className="text-ink-secondary">Mobile Number</p>
                  <p className="tabular-nums font-semibold text-navy-900">{complaint.citizenPhone}</p>
                </div>
              </div>
            </div>

            {(complaint.areaLocality || complaint.nearbyLandmark || complaint.additionalDirections) && (
              <div className="mt-4 rounded-civic border border-border bg-canvas/70 p-3.5">
                <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-marigold-700">
                  <MapPin className="h-3.5 w-3.5" />
                  Location Details
                </div>
                <dl className="mt-2.5 grid grid-cols-1 gap-2.5 text-xs sm:grid-cols-2">
                  {complaint.areaLocality && (
                    <div>
                      <dt className="text-ink-secondary">Area / Street / Locality</dt>
                      <dd className="mt-0.5 font-semibold text-navy-900">{complaint.areaLocality}</dd>
                    </div>
                  )}
                  {complaint.nearbyLandmark && (
                    <div>
                      <dt className="text-ink-secondary">Nearby Landmark</dt>
                      <dd className="mt-0.5 font-semibold text-navy-900">{complaint.nearbyLandmark}</dd>
                    </div>
                  )}
                  {complaint.additionalDirections && (
                    <div className="sm:col-span-2">
                      <dt className="text-ink-secondary">Additional Directions</dt>
                      <dd className="mt-0.5 whitespace-pre-line text-ink-primary">{complaint.additionalDirections}</dd>
                    </div>
                  )}
                </dl>
              </div>
            )}

            <div className="mt-4">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-ink-secondary">Description</h2>
              <p className="mt-1.5 whitespace-pre-line text-sm leading-relaxed text-ink-primary">{complaint.description}</p>
            </div>

            {complaint.photoUrl && (
              <div className="mt-4">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-ink-secondary">Evidence Photo</h2>
                <img src={complaint.photoUrl} alt="Complaint evidence" className="mt-2 max-h-80 w-full rounded-civic border border-border object-cover" />
              </div>
            )}

            <div className="mt-5 flex justify-end border-t border-border pt-4">
              <Button variant="danger" size="sm" onClick={() => setDeleteOpen(true)}>
                <Trash2 className="h-4 w-4" />
                Soft-Delete Invalid Complaint
              </Button>
            </div>
          </Card>

          <Card>
            <CardHeader title="Complete Status History" />
            <div className="mt-5">
              <StatusTimeline entries={complaint.statusHistory} domain="complaint" />
            </div>
          </Card>
        </div>

        <div className="lg:col-span-5">
          <Card className="sticky top-20">
            <CardHeader title="Update Complaint Status" subtitle="Officers may move directly to Resolved when work is already complete." />
            <form onSubmit={handleUpdateStatus} className="mt-4 space-y-4">
              <Select label="New Status" value={nextStatus} onChange={(e) => setNextStatus(e.target.value)}>
                {COMPLAINT_STATUSES.map((s) => (
                  <option key={s.value} value={s.value}>{getComplaintStatusLabel(s.value)}</option>
                ))}
              </Select>
              <Textarea
                label="Progress Description / Official Note"
                placeholder="Document action taken, inspection findings, or resolution details..."
                value={progressNote}
                error={statusError}
                onChange={(e) => setProgressNote(e.target.value)}
              />
              {statusSaved && (
                <div className="flex items-center gap-2 rounded-civic border border-civicGreen-100 bg-civicGreen-50 px-3 py-2 text-xs font-semibold text-civicGreen-700">
                  <CheckCircle2 className="h-4 w-4" />
                  Status updated and citizen notified.
                </div>
              )}
              <Button type="submit" variant="green" fullWidth size="lg" disabled={statusMutation.isPending}>
                {statusMutation.isPending ? 'Saving...' : 'Save Status Update'}
              </Button>
            </form>
          </Card>
        </div>
      </div>

      <Modal
        open={deleteOpen}
        onClose={() => { setDeleteOpen(false); setDeleteError(''); }}
        title="Soft-Delete Complaint"
        subtitle={`Ticket ${complaint.complaintNumber} — Audit record preserved`}
        footer={
          <>
            <Button variant="secondary" onClick={() => setDeleteOpen(false)}>Cancel</Button>
            <Button variant="danger" onClick={handleConfirmSoftDelete} disabled={deleteMutation.isPending}>
              {deleteMutation.isPending ? 'Deleting...' : 'Confirm Soft Delete'}
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <p className="text-sm text-ink-secondary">
            Removes the complaint from active lists immediately while preserving an audit record. The submitting citizen ({complaint.citizenName}) will be notified with your reason.
          </p>
          <Textarea
            label="Mandatory Deletion Reason"
            placeholder="e.g., Duplicate submission or invalid non-civic entry."
            value={deleteReason}
            error={deleteError}
            onChange={(e) => setDeleteReason(e.target.value)}
          />
        </div>
      </Modal>
    </OfficerLayout>
  );
}
