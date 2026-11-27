import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { ArrowRight, FolderPlus, MapPin, SlidersHorizontal } from 'lucide-react';
import { OfficerLayout } from '../../components/layout/OfficerLayout';
import { ErrorState, SkeletonCard } from '../../components/ui/States';
import { CivicDawnBackdrop } from '../../components/ui/CivicDawnBackdrop';
import { Card, CardHeader } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { StatusBadge, VisibilityBadge } from '../../components/ui/Badge';
import { VillageAtAGlanceSection } from '../../components/village/VillageAtAGlanceSection';
import { COMPLAINT_STATUSES, formatDate, getCategoryLabel } from '../../lib/constants';
import { api, getApiErrorMessage } from '../../lib/api';

const STATUS_BAR_COLORS = {
  SUBMITTED: '#64748B',
  ASSIGNED_TO_OFFICER: '#16324F',
  WORK_STARTED: '#D97706',
  IN_PROGRESS: '#166370',
  RESOLVED: '#15803D'
};

export function OfficerDashboardPage() {
  const overviewQuery = useQuery({
    queryKey: ['village', 'overview'],
    queryFn: async () => (await api.get('/village/overview')).data.data
  });

  const complaintsQuery = useQuery({
    queryKey: ['complaints', 'manage', 'dashboard'],
    queryFn: async () => (await api.get('/complaints/manage', { params: { limit: 100 } })).data.data.complaints
  });

  const projectsQuery = useQuery({
    queryKey: ['projects', 'officer', 'dashboard'],
    queryFn: async () => (await api.get('/projects', { params: { limit: 5 } })).data.data.projects
  });

  if (overviewQuery.isLoading) {
    return (
      <OfficerLayout>
        <div className="space-y-4">
          <SkeletonCard lines={3} />
          <SkeletonCard lines={5} />
        </div>
      </OfficerLayout>
    );
  }

  if (overviewQuery.isError) {
    return (
      <OfficerLayout>
        <ErrorState message={getApiErrorMessage(overviewQuery.error)} onRetry={() => overviewQuery.refetch()} />
      </OfficerLayout>
    );
  }

  const { village, statistics, summary } = overviewQuery.data;
  const complaints = complaintsQuery.data || [];
  const openComplaints = complaints.filter((c) => c.status !== 'RESOLVED');
  const projects = projectsQuery.data || [];

  const statusChartData = COMPLAINT_STATUSES.map((s) => ({
    key: s.value,
    name: s.label.replace('Assigned to Officer', 'Assigned'),
    count: complaints.filter((c) => c.status === s.value).length
  }));

  return (
    <OfficerLayout>
      <section className="bg-dawn-hero relative overflow-hidden rounded-civic border border-navy-800 p-5 text-white shadow-civic-md sm:p-7">
        <CivicDawnBackdrop className="absolute bottom-0 right-0 h-44 w-[440px] opacity-80 sm:h-52 sm:w-[540px]" />
        <div className="relative flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="inline-flex items-center gap-1.5 rounded-full border border-marigold-500/35 bg-marigold-500/15 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-marigold-100">
              <MapPin className="h-3.5 w-3.5 text-marigold-200" />
              LGD {village.village_code} · Operations Overview
            </p>
            <h1 className="mt-2 font-display text-2xl font-extrabold tracking-tight sm:text-3xl">
              {village.village_name} Officer Dashboard
            </h1>
            <p className="mt-1 max-w-xl text-xs text-navy-100 sm:text-sm">
              Triage citizen grievances, publish project milestones, and maintain audited village statistics.
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <Link to="/officer/projects/new">
              <Button variant="green" size="sm">
                <FolderPlus className="h-4 w-4" />
                New Project
              </Button>
            </Link>
            <Link to="/officer/statistics">
              <Button variant="marigold" size="sm">
                <SlidersHorizontal className="h-4 w-4" />
                Village Statistics
              </Button>
            </Link>
          </div>
        </div>
      </section>

      <VillageAtAGlanceSection village={village} statistics={statistics} role="officer" />

      <div className="mt-6 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {[
          { label: 'Pending / Open Issues', value: openComplaints.length, sub: `${complaints.length} active total`, to: '/officer/complaints' },
          { label: 'Private Complaints', value: complaints.filter((c) => c.visibility === 'private').length, sub: 'Confidential handling', to: '/officer/complaints' },
          { label: 'Ongoing Projects', value: summary.ongoingProjects, sub: `${summary.totalProjects} total projects`, to: '/officer/projects' },
          { label: 'Completed Projects', value: summary.completedProjects, sub: 'Delivered village works', to: '/officer/projects' }
        ].map((item) => (
          <Link key={item.label} to={item.to} className="block">
            <Card padding="p-4" className="h-full transition hover:border-navy-700">
              <p className="text-xs font-medium text-ink-secondary">{item.label}</p>
              <p className="tabular-nums mt-2 font-display text-2xl font-extrabold text-navy-900">{item.value}</p>
              <p className="mt-0.5 text-xs text-ink-muted">{item.sub}</p>
            </Card>
          </Link>
        ))}
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <CardHeader
            title="Action Queue — Open Village Complaints"
            subtitle="Includes both public and private grievances"
            action={
              <Link to="/officer/complaints" className="inline-flex items-center gap-1 text-xs font-semibold text-civicTeal-700 hover:underline">
                Manage all <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            }
          />
          <div className="mt-4 space-y-3">
            {openComplaints.length === 0 ? (
              <p className="py-6 text-center text-sm text-ink-secondary">No open complaints pending in your village.</p>
            ) : (
              openComplaints.slice(0, 4).map((complaint) => (
                <Link
                  key={complaint.id}
                  to={`/officer/complaints/${complaint.id}`}
                  className="block rounded-civic border border-border bg-canvas/60 p-3.5 transition hover:border-navy-700 hover:bg-surface"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-bold text-civicTeal-700">{complaint.complaintNumber}</span>
                      <VisibilityBadge visibility={complaint.visibility} />
                    </div>
                    <StatusBadge status={complaint.status} domain="complaint" />
                  </div>
                  <p className="mt-1 font-display text-sm font-bold text-navy-900">
                    {getCategoryLabel(complaint.category, complaint.otherCategoryText)}
                  </p>
                  <p className="mt-1 line-clamp-2 text-xs text-ink-secondary">{complaint.description}</p>
                  <p className="mt-2 text-[11px] text-ink-muted">
                    Citizen: {complaint.citizenName} · {formatDate(complaint.createdAt)}
                  </p>
                </Link>
              ))
            )}
          </div>
        </Card>

        <div className="space-y-6 lg:col-span-5">
          <Card>
            <CardHeader title="Complaint Status Breakdown" subtitle="Live counts across five stages" />
            <div className="mt-4 h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={statusChartData} margin={{ top: 8, right: 8, left: -16, bottom: 8 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#DDD8CE" />
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#4E5D6C' }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#4E5D6C' }} />
                  <Tooltip />
                  <Bar dataKey="count" radius={[5, 5, 0, 0]} maxBarSize={42}>
                    {statusChartData.map((entry) => (
                      <Cell key={entry.key} fill={STATUS_BAR_COLORS[entry.key]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>

          <Card>
            <CardHeader
              title="Project Progress Snapshot"
              action={
                <Link to="/officer/projects" className="inline-flex items-center gap-1 text-xs font-semibold text-civicTeal-700 hover:underline">
                  All projects <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              }
            />
            <div className="mt-4 space-y-3">
              {projects.length === 0 ? (
                <p className="py-4 text-center text-xs text-ink-secondary">No village projects created yet.</p>
              ) : (
                projects.slice(0, 3).map((p) => (
                  <Link key={p.id} to={`/officer/projects/${p.id}`} className="block rounded-civic border border-border bg-canvas/60 p-3 hover:border-navy-700">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="truncate font-semibold text-navy-900">{p.projectName}</span>
                      <span className="tabular-nums shrink-0 font-bold text-civicGreen-700">{p.progress}%</span>
                    </div>
                    <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-subtle">
                      <div className="h-full rounded-full bg-civicGreen-700" style={{ width: `${p.progress}%` }} />
                    </div>
                  </Link>
                ))
              )}
            </div>
          </Card>
        </div>
      </div>
    </OfficerLayout>
  );
}
