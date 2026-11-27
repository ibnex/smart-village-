import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, CheckCircle2, Pencil } from 'lucide-react';
import { OfficerLayout } from '../../components/layout/OfficerLayout';
import { Card, CardHeader } from '../../components/ui/Card';
import { Input, Select, Textarea } from '../../components/ui/Input';
import { Button } from '../../components/ui/Button';
import { StatusBadge } from '../../components/ui/Badge';
import { ErrorState, SkeletonCard } from '../../components/ui/States';
import { StatusTimeline } from '../../components/domain/StatusTimeline';
import { PROJECT_STATUSES, formatCurrencyINR, formatDate, getProjectCategoryLabel, getProjectStatusLabel } from '../../lib/constants';
import { api, getApiErrorMessage } from '../../lib/api';

export function OfficerProjectDetailPage() {
  const { id } = useParams();
  const queryClient = useQueryClient();

  const { data: project, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['projects', 'detail', id],
    queryFn: async () => (await api.get(`/projects/${id}`)).data.data.project
  });

  const [progress, setProgress] = useState(0);
  const [status, setStatus] = useState('ONGOING');
  const [note, setNote] = useState('');
  const [formError, setFormError] = useState('');
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (project) {
      setProgress(project.progress);
      setStatus(project.status);
    }
  }, [project]);

  const progressMutation = useMutation({
    mutationFn: async (payload) => (await api.patch(`/projects/${id}/progress`, payload)).data,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['projects'] });
      queryClient.invalidateQueries({ queryKey: ['village', 'overview'] });
      setNote('');
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    },
    onError: (err) => setFormError(getApiErrorMessage(err, 'Failed to update progress.'))
  });

  if (isLoading) return <OfficerLayout><SkeletonCard lines={6} /></OfficerLayout>;
  if (isError || !project) {
    return <OfficerLayout><ErrorState title="Project not found" message={getApiErrorMessage(error)} onRetry={refetch} /></OfficerLayout>;
  }

  const handleSaveProgress = (e) => {
    e.preventDefault();
    const num = Number(progress);
    if (!Number.isInteger(num) || num < 0 || num > 100) {
      setFormError('Progress must be a whole number between 0 and 100.');
      return;
    }
    if (note.trim().length < 5) {
      setFormError('Add a milestone note (at least 5 characters).');
      return;
    }
    setFormError('');
    progressMutation.mutate({ progress: num, status, note: note.trim() });
  };

  return (
    <OfficerLayout>
      <div className="mb-4 flex items-center justify-between gap-3">
        <Link to="/officer/projects" className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink-secondary hover:text-navy-900">
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Manage Projects
        </Link>
        <Link to={`/officer/projects/${project.id}/edit`}>
          <Button size="sm" variant="secondary">
            <Pencil className="h-3.5 w-3.5" />
            Edit Details
          </Button>
        </Link>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-7">
          <Card>
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border pb-4">
              <div>
                <p className="text-xs font-semibold text-civicTeal-700">{getProjectCategoryLabel(project.category)}</p>
                <h1 className="mt-1 font-display text-xl font-bold text-navy-900">{project.projectName}</h1>
              </div>
              <StatusBadge status={project.status} domain="project" />
            </div>

            <div className="mt-4">
              <div className="flex justify-between text-xs font-semibold">
                <span className="text-ink-secondary">Current Completion</span>
                <span className="tabular-nums text-navy-900">{project.progress}%</span>
              </div>
              <div className="mt-1.5 h-2.5 w-full overflow-hidden rounded-full bg-subtle">
                <div className="h-full rounded-full bg-civicGreen-700" style={{ width: `${project.progress}%` }} />
              </div>
            </div>

            <p className="mt-4 text-sm leading-relaxed text-ink-primary">{project.description}</p>

            <dl className="mt-5 grid grid-cols-1 gap-3 border-t border-border pt-4 sm:grid-cols-3">
              <div className="rounded-civic border border-border bg-canvas p-3">
                <dt className="text-xs text-ink-secondary">Budget</dt>
                <dd className="tabular-nums mt-0.5 font-display text-sm font-bold text-navy-900">{formatCurrencyINR(project.budget)}</dd>
              </div>
              <div className="rounded-civic border border-border bg-canvas p-3">
                <dt className="text-xs text-ink-secondary">Start Date</dt>
                <dd className="mt-0.5 font-display text-sm font-bold text-navy-900">{formatDate(project.startDate)}</dd>
              </div>
              <div className="rounded-civic border border-border bg-canvas p-3">
                <dt className="text-xs text-ink-secondary">Expected End</dt>
                <dd className="mt-0.5 font-display text-sm font-bold text-navy-900">{formatDate(project.expectedEndDate)}</dd>
              </div>
            </dl>
          </Card>

          <Card>
            <CardHeader title="Progress History" />
            <div className="mt-5">
              <StatusTimeline entries={project.progressHistory} domain="project" />
            </div>
          </Card>
        </div>

        <div className="lg:col-span-5">
          <Card className="sticky top-20">
            <CardHeader title="Update Project Progress" subtitle="Every update appends a timestamped audit entry" />
            <form onSubmit={handleSaveProgress} className="mt-4 space-y-4">
              <div>
                <div className="flex items-center justify-between text-sm font-medium">
                  <label htmlFor="progress-range">Completion Percentage</label>
                  <span className="tabular-nums font-bold text-navy-900">{progress}%</span>
                </div>
                <input
                  id="progress-range"
                  type="range"
                  min={0}
                  max={100}
                  value={progress}
                  onChange={(e) => setProgress(Number(e.target.value))}
                  className="mt-2 w-full accent-navy-900"
                />
                <div className="mt-2">
                  <Input type="number" min={0} max={100} value={progress} onChange={(e) => setProgress(e.target.value)} />
                </div>
              </div>

              <Select label="Project Status" value={status} onChange={(e) => setStatus(e.target.value)}>
                {PROJECT_STATUSES.map((s) => (
                  <option key={s.value} value={s.value}>{getProjectStatusLabel(s.value)}</option>
                ))}
              </Select>

              <Textarea
                label="Milestone Note"
                placeholder="Describe completed work or reason for hold/update..."
                value={note}
                error={formError}
                onChange={(e) => setNote(e.target.value)}
              />

              {saved && (
                <div className="flex items-center gap-2 rounded-civic border border-civicGreen-100 bg-civicGreen-50 px-3 py-2 text-xs font-semibold text-civicGreen-700">
                  <CheckCircle2 className="h-4 w-4" />
                  Project progress updated.
                </div>
              )}

              <Button type="submit" variant="green" fullWidth size="lg" disabled={progressMutation.isPending}>
                {progressMutation.isPending ? 'Recording...' : 'Record Progress Update'}
              </Button>
            </form>
          </Card>
        </div>
      </div>
    </OfficerLayout>
  );
}
