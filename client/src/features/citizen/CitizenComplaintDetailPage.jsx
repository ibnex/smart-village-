import { Link, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, MapPin, ShieldCheck } from 'lucide-react';
import { CitizenLayout } from '../../components/layout/CitizenLayout';
import { Card, CardHeader } from '../../components/ui/Card';
import { StatusBadge, VisibilityBadge } from '../../components/ui/Badge';
import { ErrorState, SkeletonCard } from '../../components/ui/States';
import { StatusTimeline } from '../../components/domain/StatusTimeline';
import { formatDateTime, getCategoryLabel } from '../../lib/constants';
import { api, getApiErrorMessage } from '../../lib/api';
import { useAuth } from '../../app/AuthContext';

export function CitizenComplaintDetailPage() {
  const { id } = useParams();
  const { user } = useAuth();

  const { data: complaint, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['complaints', 'detail', id],
    queryFn: async () => (await api.get(`/complaints/${id}`)).data.data.complaint
  });

  if (isLoading) return <CitizenLayout><SkeletonCard lines={6} /></CitizenLayout>;
  if (isError || !complaint) {
    return (
      <CitizenLayout>
        <ErrorState
          title="Complaint not accessible"
          message={getApiErrorMessage(error, 'This complaint is unavailable or private to another citizen.')}
          onRetry={refetch}
        />
        <Link to="/citizen/complaints" className="mt-4 inline-block text-sm font-semibold text-navy-900 underline">
          Return to Village Complaints
        </Link>
      </CitizenLayout>
    );
  }

  const isOwner = complaint.citizenId === user?.id;

  return (
    <CitizenLayout>
      <Link
        to={isOwner ? '/citizen/my-complaints' : '/citizen/complaints'}
        className="mb-4 inline-flex items-center gap-1.5 text-xs font-semibold text-ink-secondary hover:text-navy-900"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to Complaints
      </Link>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border pb-4">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-bold text-civicTeal-700">{complaint.complaintNumber}</span>
                <VisibilityBadge visibility={complaint.visibility} />
              </div>
              <h1 className="mt-1 font-display text-xl font-bold text-navy-900">
                {getCategoryLabel(complaint.category, complaint.otherCategoryText)}
              </h1>
              <p className="mt-1 text-xs text-ink-secondary">Submitted on {formatDateTime(complaint.createdAt)}</p>
            </div>
            <StatusBadge status={complaint.status} domain="complaint" />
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
            <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-ink-primary">{complaint.description}</p>
          </div>

          {complaint.photoUrl && (
            <div className="mt-5">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-ink-secondary">Attached Photo</h2>
              <img
                src={complaint.photoUrl}
                alt="Submitted complaint evidence"
                className="mt-2 max-h-80 w-full rounded-civic border border-border object-cover"
              />
            </div>
          )}

          {!isOwner && (
            <div className="mt-5 flex items-center gap-2 rounded-civic border border-border bg-canvas px-3.5 py-2.5 text-xs text-ink-secondary">
              <ShieldCheck className="h-4 w-4 text-civicGreen-700" />
              Complainant name and contact details are withheld to protect citizen privacy.
            </div>
          )}
        </Card>

        <Card className="lg:col-span-5">
          <CardHeader title="Resolution Timeline" subtitle="Every status update logged by administration" />
          <div className="mt-5">
            <StatusTimeline entries={complaint.statusHistory} domain="complaint" />
          </div>
        </Card>
      </div>
    </CitizenLayout>
  );
}
