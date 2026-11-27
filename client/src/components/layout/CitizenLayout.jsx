import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import {
  BarChart3,
  Bell,
  Building2,
  ClipboardList,
  FileText,
  FolderKanban,
  Home,
  Hospital,
  KeyRound,
  Languages,
  LogOut,
  MapPin,
  Menu,
  PlusCircle,
  X
} from 'lucide-react';
import { LanguageSwitcher } from '../navigation/LanguageSwitcher';
import { LogoutConfirmModal } from '../ui/Modal';
import { useAuth } from '../../app/AuthContext';
import { api } from '../../lib/api';

const DESKTOP_NAV = [
  { to: '/citizen', labelKey: 'nav.dashboard', icon: Home, end: true },
  { to: '/citizen/village', labelKey: 'nav.village', icon: MapPin },
  { to: '/citizen/statistics', labelKey: 'nav.statistics', icon: BarChart3 },
  { to: '/citizen/facilities', labelKey: 'nav.facilities', icon: Hospital },
  { to: '/citizen/complaints', labelKey: 'nav.villageComplaints', icon: ClipboardList },
  { to: '/citizen/my-complaints', labelKey: 'nav.myComplaints', icon: FileText },
  { to: '/citizen/projects', labelKey: 'nav.projects', icon: FolderKanban }
];

export function CitizenLayout({ children }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const [moreOpen, setMoreOpen] = useState(false);
  const [logoutOpen, setLogoutOpen] = useState(false);

  const unreadQuery = useQuery({
    queryKey: ['notifications-unread-count'],
    queryFn: async () => (await api.get('/notifications/unread-count')).data.data.unreadCount,
    enabled: Boolean(user)
  });

  const unreadCount = unreadQuery.data || 0;
  const loc = user?.village;

  const handleLogout = async () => {
    setLogoutOpen(false);
    setMoreOpen(false);
    await logout();
    navigate('/');
  };

  return (
    <div className="min-h-screen bg-canvas pb-20 text-ink-primary lg:pb-8">
      <header className="sticky top-0 z-30 border-b border-border bg-surface shadow-civic">
        <div className="dawn-accent-bar h-1 w-full" />
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-4 py-3 sm:px-6">
          <Link to="/citizen" className="flex min-w-0 items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-civic bg-navy-800 text-marigold-200 ring-1 ring-marigold-500/30">
              <Building2 className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <p className="truncate font-display text-sm font-bold text-navy-900">
                {loc?.village_name || `Village ${user?.villageId || ''}`}
              </p>
              <p className="truncate text-[11px] text-ink-secondary">
                {loc ? `${loc.subdistrict_name}, ${loc.district_name}` : t('app.brand')}
              </p>
            </div>
          </Link>

          <div className="flex items-center gap-2">
            <div className="hidden md:block">
              <LanguageSwitcher compact />
            </div>

            <Link
              to="/citizen/notifications"
              aria-label={t('nav.notifications')}
              className="relative flex h-10 w-10 items-center justify-center rounded-civic border border-border bg-canvas text-navy-900 transition hover:bg-subtle"
            >
              <Bell className="h-4 w-4" />
              {unreadCount > 0 && (
                <span className="absolute -right-1 -top-1 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-bold text-white">
                  {unreadCount}
                </span>
              )}
            </Link>

            <Link
              to="/citizen/account"
              aria-label={t('nav.accountSecurity')}
              title={t('nav.accountSecurity')}
              className="hidden h-10 w-10 items-center justify-center rounded-civic border border-border bg-canvas text-navy-900 transition hover:bg-subtle lg:flex"
            >
              <KeyRound className="h-4 w-4" />
            </Link>

            <Link
              to="/citizen/complaints/new"
              className="hidden min-h-[40px] items-center gap-1.5 rounded-civic bg-civicGreen-700 px-3.5 text-xs font-semibold text-white transition hover:bg-civicGreen-800 lg:inline-flex"
            >
              <PlusCircle className="h-4 w-4" />
              {t('nav.raiseComplaint')}
            </Link>

            <button
              type="button"
              onClick={() => setLogoutOpen(true)}
              className="hidden h-10 items-center gap-1.5 rounded-civic border border-border bg-surface px-3 text-xs font-semibold text-ink-secondary transition hover:bg-subtle hover:text-ink-primary lg:inline-flex"
            >
              <LogOut className="h-4 w-4" />
              {t('common.logout')}
            </button>
          </div>
        </div>

        <nav className="hidden border-t border-border bg-canvas/70 lg:block" aria-label="Citizen navigation">
          <div className="mx-auto flex max-w-6xl items-center gap-1 px-6">
            {DESKTOP_NAV.map(({ to, labelKey, icon: Icon, end }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                className={({ isActive }) =>
                  `inline-flex items-center gap-2 border-b-2 px-3.5 py-3 text-xs font-semibold transition ${
                    isActive
                      ? 'border-marigold-600 bg-marigold-50/50 text-navy-900'
                      : 'border-transparent text-ink-secondary hover:border-navy-200 hover:text-navy-900'
                  }`
                }
              >
                <Icon className="h-4 w-4" />
                {t(labelKey)}
              </NavLink>
            ))}
          </div>
        </nav>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6">{children}</main>

      <nav
        className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-surface lg:hidden"
        aria-label="Mobile citizen navigation"
      >
        <div className="grid grid-cols-5">
          <NavLink
            to="/citizen"
            end
            className={({ isActive }) =>
              `flex flex-col items-center justify-center gap-1 py-2.5 text-[11px] font-semibold ${
                isActive ? 'text-navy-900' : 'text-ink-secondary'
              }`
            }
          >
            <Home className="h-5 w-5" />
            <span>{t('nav.home')}</span>
          </NavLink>
          <NavLink
            to="/citizen/complaints"
            className={({ isActive }) =>
              `flex flex-col items-center justify-center gap-1 py-2.5 text-[11px] font-semibold ${
                isActive ? 'text-navy-900' : 'text-ink-secondary'
              }`
            }
          >
            <ClipboardList className="h-5 w-5" />
            <span>{t('nav.issues')}</span>
          </NavLink>
          <NavLink
            to="/citizen/complaints/new"
            className="flex flex-col items-center justify-center gap-1 py-1.5 text-[11px] font-bold text-civicGreen-700"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-civicGreen-700 text-white shadow-sm">
              <PlusCircle className="h-5 w-5" />
            </span>
            <span>{t('nav.raise')}</span>
          </NavLink>
          <NavLink
            to="/citizen/projects"
            className={({ isActive }) =>
              `flex flex-col items-center justify-center gap-1 py-2.5 text-[11px] font-semibold ${
                isActive ? 'text-navy-900' : 'text-ink-secondary'
              }`
            }
          >
            <FolderKanban className="h-5 w-5" />
            <span>{t('nav.projects')}</span>
          </NavLink>
          <button
            type="button"
            onClick={() => setMoreOpen(true)}
            className="flex flex-col items-center justify-center gap-1 py-2.5 text-[11px] font-semibold text-ink-secondary"
          >
            <Menu className="h-5 w-5" />
            <span>{t('nav.more')}</span>
          </button>
        </div>
      </nav>

      {moreOpen && (
        <div className="fixed inset-0 z-50 flex items-end bg-navy-900/50 lg:hidden" role="dialog" aria-modal="true">
          <div className="w-full rounded-t-2xl border-t border-border bg-surface p-5">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <div>
                <p className="font-display text-sm font-bold text-navy-900">{user?.name}</p>
                <p className="text-xs text-ink-secondary">
                  {loc?.village_name || user?.villageId}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setMoreOpen(false)}
                aria-label={t('common.close')}
                className="flex h-9 w-9 items-center justify-center rounded-civic text-ink-secondary hover:bg-subtle"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-3 grid grid-cols-1 gap-1.5">
              {[
                { to: '/citizen/village', labelKey: 'nav.villageOverview', icon: MapPin },
                { to: '/citizen/statistics', labelKey: 'nav.populationStats', icon: BarChart3 },
                { to: '/citizen/facilities', labelKey: 'nav.schoolsHospitals', icon: Hospital },
                { to: '/citizen/my-complaints', labelKey: 'nav.myComplaints', icon: FileText },
                { to: '/citizen/notifications', labelKey: 'nav.notifications', icon: Bell },
                { to: '/citizen/language', labelKey: 'nav.languagePrefs', icon: Languages },
                { to: '/citizen/account', labelKey: 'nav.accountSecurity', icon: KeyRound }
              ].map(({ to, labelKey, icon: Icon }) => (
                <Link
                  key={to}
                  to={to}
                  onClick={() => setMoreOpen(false)}
                  className="flex min-h-[44px] items-center gap-3 rounded-civic px-3 text-sm font-medium text-ink-primary hover:bg-subtle"
                >
                  <Icon className="h-4 w-4 text-navy-700" />
                  {t(labelKey)}
                </Link>
              ))}

              <button
                type="button"
                onClick={() => {
                  setMoreOpen(false);
                  setLogoutOpen(true);
                }}
                className="mt-2 flex min-h-[44px] items-center gap-3 rounded-civic border border-red-200 bg-red-50 px-3 text-sm font-semibold text-red-700"
              >
                <LogOut className="h-4 w-4" />
                {t('common.logout')}
              </button>
            </div>
          </div>
        </div>
      )}

      <LogoutConfirmModal
        open={logoutOpen}
        onClose={() => setLogoutOpen(false)}
        onConfirm={handleLogout}
        userName={user?.name}
      />
    </div>
  );
}
