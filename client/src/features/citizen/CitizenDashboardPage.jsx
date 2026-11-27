import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowRight, BadgeCheck, ClipboardList, FolderKanban, Home, MapPin, MessageSquareText, PlusCircle, School } from 'lucide-react';
import { CitizenLayout } from '../../components/layout/CitizenLayout';
import { Card, CardHeader } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { StatusBadge } from '../../components/ui/Badge';
import { ErrorState, SkeletonCard } from '../../components/ui/States';
import { CivicDawnBackdrop } from '../../components/ui/CivicDawnBackdrop';
import { VillageAtAGlanceSection } from '../../components/village/VillageAtAGlanceSection';
import { formatCurrencyINR, formatDate, getCategoryLabel } from '../../lib/constants';
import { api, getApiErrorMessage } from '../../lib/api';
import { useAuth } from '../../app/AuthContext';

export function CitizenDashboardPage() {
  const { user } = useAuth();

  const overviewQuery = useQuery({
    queryKey: ['village', 'overview'],
    queryFn: async () => (await api.get('/village/overview')).data.data
  });

  const projectsQuery = useQuery({
    queryKey: ['projects', 'dashboard'],
    queryFn: async () => (await api.get('/projects', { params: { limit: 3 } })).data.data.projects
  });

  const publicComplaintsQuery = useQuery({
    queryKey: ['complaints', 'public', 'dashboard'],
    queryFn: async () => (await api.get('/complaints/public', { params: { limit: 3 } })).data.data.complaints
  });

  const myComplaintsQuery = useQuery({
    queryKey: ['complaints', 'mine', 'count'],
    queryFn: async () => (await api.get('/complaints/mine', { params: { limit: 1 } })).data.meta?.total || 0
  });

  if (overviewQuery.isLoading) {
    return (
      <CitizenLayout>
        <div className="space-y-4">
          <SkeletonCard lines={3} />
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <SkeletonCard lines={4} />
            <SkeletonCard lines={4} />
          </div>
        </div>
      </CitizenLayout>
    );
  }

  if (overviewQuery.isError) {
    return (
      <CitizenLayout>
        <ErrorState message={getApiErrorMessage(overviewQuery.error)} onRetry={() => overviewQuery.refetch()} />
      </CitizenLayout>
    );
  }

  const { village, assignedOfficer, statistics, summary } = overviewQuery.data;
  const projects = projectsQuery.data || [];
  const publicComplaints = publicComplaintsQuery.data || [];

  return (
    <CitizenLayout>
      <section className="bg-dawn-hero relative overflow-hidden rounded-civic border border-navy-800 p-5 text-white shadow-civic-md sm:p-7">
        <CivicDawnBackdrop className="absolute bottom-0 right-0 h-44 w-[440px] opacity-85 sm:h-52 sm:w-[540px]" />
        <div className="relative flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="inline-flex items-center gap-1.5 rounded-full border border-marigold-500/35 bg-marigold-500/15 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-marigold-100">
              <MapPin className="h-3.5 w-3.5 text-marigold-200" />
              LGD Code {village.village_code} · {village.subdistrict_name}, {village.district_name}
            </p>
            <h1 className="mt-2 font-display text-2xl font-extrabold tracking-tight sm:text-3xl">
              {village.village_name} Village Portal
            </h1>
            <p className="mt-1 max-w-xl text-xs text-navy-100 sm:text-sm">
              Welcome back, {user?.name}. Inspect verified village records and track local civic works.
            </p>
          </div>

          <div className="flex flex-wrap gap-2.5">
            <Link to="/citizen/complaints/new">
              <Button variant="marigold" size="md">
                <PlusCircle className="h-4 w-4" />
                Raise a Complaint
              </Button>
            </Link>
            <Link to="/citizen/my-complaints">
              <Button
                variant="secondary"
                size="md"
                className="border-white/25 bg-white/10 text-white hover:bg-white/20"
              >
                My Complaints ({myComplaintsQuery.data ?? 0})
              </Button>
            </Link>
          </div>
        </div>
      </section>

      <VillageAtAGlanceSection village={village} statistics={statistics} role="citizen" />

      <section className="mt-6 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {[
          {
            label: 'Village Projects',
            value: summary.totalProjects,
            sub: `${summary.ongoingProjects} ongoing · ${summary.completedProjects} completed`,
            icon: FolderKanban,
            to: '/citizen/projects'
          },
          {
            label: 'Public Village Issues',
            value: summary.publicComplaints,
            sub: `${summary.openComplaints} currently open`,
            icon: ClipboardList,
            to: '/citizen/complaints'
          },
          {
            label: 'My Complaints',
            value: myComplaintsQuery.data ?? 0,
            sub: 'Public & private submissions',
            icon: MessageSquareText,
            to: '/citizen/my-complaints'
          },
          {
            label: 'Village Officer',
            value: assignedOfficer ? assignedOfficer.name : 'Pending',
            sub: assignedOfficer ? 'Approved official' : 'Not assigned yet',
            icon: BadgeCheck,
            to: '/citizen/village',
            isTextValue: true
          }
        ].map(({ label, value, sub, icon: Icon, to, isTextValue }) => (
          <Link
            key={label}
            to={to}
            className="group rounded-civic border border-border bg-surface p-4 transition hover:border-navy-700"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-ink-secondary">{label}</span>
              <Icon className="h-4 w-4 text-navy-700" />
            </div>
            <p className={`mt-2 font-display font-extrabold text-navy-900 ${isTextValue ? 'truncate text-base sm:text-lg' : 'tabular-nums text-2xl'}`}>
              {value}
            </p>
            <p className="mt-0.5 text-xs text-ink-secondary group-hover:text-navy-700">{sub}</p>
          </Link>
        ))}
      </section>

      <section className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <CardHeader
            title="Active Development Projects"
            subtitle="Official public works tracked by your Village Officer"
            action={
              <Link to="/citizen/projects" className="inline-flex items-center gap-1 text-xs font-semibold text-civicTeal-700 hover:underline">
                View all <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            }
          />
          <div className="mt-4 space-y-3.5">
            {projects.length === 0 ? (
              <p className="py-6 text-center text-sm text-ink-secondary">No development projects published for your village yet.</p>
            ) : (
              projects.map((project) => (
                <Link
                  key={project.id}
                  to={`/citizen/projects/${project.id}`}
                  className="block rounded-civic border border-border bg-canvas/60 p-4 transition hover:border-navy-600 hover:bg-surface"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <p className="font-display text-sm font-bold text-navy-900">{project.projectName}</p>
                    <StatusBadge status={project.status} domain="project" />
                  </div>
                  <div className="mt-2.5 flex items-center justify-between text-xs text-ink-secondary">
                    <span>Budget: {formatCurrencyINR(project.budget)}</span>
                    <span className="tabular-nums font-bold text-navy-900">{project.progress}%</span>
                  </div>
                  <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-subtle">
                    <div className="h-full rounded-full bg-civicGreen-700" style={{ width: `${project.progress}%` }} />
                  </div>
                  <p className="mt-2 text-[11px] text-ink-secondary">Target: {formatDate(project.expectedEndDate)}</p>
                </Link>
              ))
            )}
          </div>
        </Card>

        <Card className="lg:col-span-5">
          <CardHeader
            title="Recent Public Village Issues"
            subtitle="Complainant identities are withheld for privacy"
            action={
              <Link to="/citizen/complaints" className="inline-flex items-center gap-1 text-xs font-semibold text-civicTeal-700 hover:underline">
                All issues <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            }
          />
          <div className="mt-4 space-y-3">
            {publicComplaints.length === 0 ? (
              <p className="py-6 text-center text-sm text-ink-secondary">No public complaints logged in your village yet.</p>
            ) : (
              publicComplaints.map((complaint) => (
                <Link
                  key={complaint.id}
                  to={`/citizen/complaints/${complaint.id}`}
                  className="block rounded-civic border border-border bg-canvas/60 p-3.5 transition hover:border-navy-600 hover:bg-surface"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-navy-900">
                      {getCategoryLabel(complaint.category, complaint.otherCategoryText)}
                    </span>
                    <StatusBadge status={complaint.status} domain="complaint" />
                  </div>
                  <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-ink-secondary">{complaint.description}</p>
                  <p className="mt-2 text-[11px] text-ink-muted">
                    {complaint.complaintNumber} · {formatDate(complaint.createdAt)}
                  </p>
                </Link>
              ))
            )}
          </div>

          <div className="mt-4 grid grid-cols-2 gap-2 border-t border-border pt-4">
            <Link to="/citizen/village" className="flex items-center gap-2 rounded-civic border border-border bg-canvas px-3 py-2.5 text-xs font-semibold text-navy-900 hover:bg-subtle">
              <Home className="h-4 w-4 text-civicGreen-700" />
              Village Overview
            </Link>
            <Link to="/citizen/facilities" className="flex items-center gap-2 rounded-civic border border-border bg-canvas px-3 py-2.5 text-xs font-semibold text-navy-900 hover:bg-subtle">
              <School className="h-4 w-4 text-civicTeal-700" />
              Schools & Clinics
            </Link>
          </div>
        </Card>
      </section>
    </CitizenLayout>
  );
}
