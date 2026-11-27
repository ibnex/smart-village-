import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Clock, LogOut, RotateCcw, XCircle } from 'lucide-react';
import { PublicLayout } from '../../components/layout/PublicLayout';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { StatusBadge } from '../../components/ui/Badge';
import { LocationCascader } from '../../components/domain/LocationCascader';
import { getApiErrorMessage } from '../../lib/api';
import { useAuth } from '../../app/AuthContext';

export function OfficerStatusPage() {
  const navigate = useNavigate();
  const { user, reapplyOfficer, logout } = useAuth();
  const [showReapply, setShowReapply] = useState(false);
  const [newLoc, setNewLoc] = useState({ stateCode: '', districtCode: '', subdistrictCode: '', villageCode: '' });
  const [locError, setLocError] = useState({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const status = user?.accountStatus || 'pending';
  const loc = user?.village;
  const isRejected = status === 'rejected';

  const handleReapply = async (e) => {
    e.preventDefault();
    setServerError('');
    if (!newLoc.villageCode) {
      setLocError({ villageCode: 'Please select a valid official village to reapply.' });
      return;
    }
    setSubmitting(true);
    try {
      await reapplyOfficer(newLoc.villageCode);
      setShowReapply(false);
      setLocError({});
    } catch (err) {
      setServerError(getApiErrorMessage(err, 'Unable to resubmit application.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <PublicLayout showAuthLinks={false}>
      <div className="mx-auto max-w-xl px-4 py-10 sm:px-6">
        <Card padding="p-6 sm:p-8">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <div
                className={`flex h-11 w-11 items-center justify-center rounded-civic ${
                  isRejected ? 'bg-red-50 text-red-700' : 'bg-amber-50 text-amber-700'
                }`}
              >
                {isRejected ? <XCircle className="h-6 w-6" /> : <Clock className="h-6 w-6" />}
              </div>
              <div>
                <h1 className="font-display text-xl font-bold text-navy-900">
                  {isRejected ? 'Officer Application Rejected' : 'Application Under Review'}
                </h1>
                <p className="text-xs text-ink-secondary">Applicant: {user?.name}</p>
              </div>
            </div>
            <StatusBadge status={status} domain="officer" />
          </div>

          <div className="mt-5 rounded-civic border border-border bg-canvas p-4 text-sm">
            <p className="text-xs font-semibold uppercase tracking-wider text-ink-secondary">Requested Village</p>
            <p className="mt-1 font-display font-bold text-navy-900">
              {loc ? `${loc.village_name} (LGD ${loc.village_code})` : `LGD ${user?.requestedVillageId}`}
            </p>
            {loc && (
              <p className="text-xs text-ink-secondary">
                {loc.subdistrict_name}, {loc.district_name}, {loc.state_name}
              </p>
            )}
          </div>

          {!isRejected ? (
            <p className="mt-4 text-sm leading-relaxed text-ink-secondary">
              Your Village Officer registration is pending Super Admin verification. Once approved, sign in again to open your village workspace.
            </p>
          ) : (
            <div className="mt-4 space-y-4">
              <div className="rounded-civic border border-red-200 bg-red-50 p-4 text-sm text-red-900">
                <p className="text-xs font-bold uppercase tracking-wider text-red-800">Rejection Reason</p>
                <p className="mt-1">
                  {user?.rejectionReason || 'Your application was rejected. Verify your requested village and reapply.'}
                </p>
              </div>

              {serverError && (
                <p className="rounded-civic border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800">
                  {serverError}
                </p>
              )}

              {!showReapply ? (
                <Button variant="primary" fullWidth onClick={() => setShowReapply(true)}>
                  <RotateCcw className="h-4 w-4" />
                  Update Village & Reapply (Same Account)
                </Button>
              ) : (
                <form onSubmit={handleReapply} className="space-y-4">
                  <LocationCascader
                    title="Select Village for Re-application"
                    value={newLoc}
                    onChange={(next) => {
                      setNewLoc(next);
                      setLocError({});
                    }}
                    errors={locError}
                  />
                  <div className="flex flex-col gap-2 sm:flex-row">
                    <Button type="submit" variant="green" fullWidth disabled={submitting}>
                      {submitting ? 'Submitting...' : 'Submit Re-application'}
                    </Button>
                    <Button variant="secondary" fullWidth onClick={() => setShowReapply(false)}>
                      Cancel
                    </Button>
                  </div>
                </form>
              )}
            </div>
          )}

          <div className="mt-6 border-t border-border pt-4">
            <Button
              variant="secondary"
              fullWidth
              onClick={async () => {
                await logout();
                navigate('/');
              }}
            >
              <LogOut className="h-4 w-4" />
              Log Out
            </Button>
          </div>
        </Card>
      </div>
    </PublicLayout>
  );
}
