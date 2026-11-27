import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import {
  BarChart3,
  Bell,
  Building2,
  ClipboardList,
  FolderKanban,
  History,
  KeyRound,
  Languages,
  LayoutDashboard,
  LogOut,
  MapPin,
  Menu,
  X
} from 'lucide-react';
import { LanguageSwitcher } from '../navigation/LanguageSwitcher';
import { LogoutConfirmModal } from '../ui/Modal';
import { useAuth } from '../../app/AuthContext';
import { api } from '../../lib/api';

const OFFICER_NAV = [
  { to: '/officer', labelKey: 'nav.dashboard', icon: LayoutDashboard, end: true },
  { to: '/officer/village', labelKey: 'nav.villageOverview', icon: MapPin },
  { to: '/officer/complaints', labelKey: 'nav.manageComplaints', icon: ClipboardList },
  { to: '/officer/projects', labelKey: 'nav.manageProjects', icon: FolderKanban },
  { to: '/officer/statistics', labelKey: 'nav.villageStatistics', icon: BarChart3 },
  { to: '/officer/statistics/history', labelKey: 'nav.correctionHistory', icon: History },
  { to: '/officer/notifications', labelKey: 'nav.notifications', icon: Bell },
  { to: '/officer/language', labelKey: 'common.language', icon: Languages },
  { to: '/officer/account', labelKey: 'nav.accountSecurity', icon: KeyRound }
];

export function OfficerLayout({ children }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const [drawerOpen, setDrawerOpen] = useState(false);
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
    setDrawerOpen(false);
    await logout();
    navigate('/');
  };

  const renderNavLinks = (onClick) => (
    <nav className="space-y-1 px-3 py-4" aria-label="Village Officer navigation">
      {OFFICER_NAV.map(({ to, labelKey, icon: Icon, end }) => (
        <NavLink
          key={to}
          to={to}
          end={end}
          onClick={onClick}
          className={({ isActive }) =>
            `flex min-h-[44px] items-center justify-between rounded-civic px-3 text-sm font-medium transition ${
              isActive
                ? 'border-l-4 border-marigold-500 bg-navy-800 text-white shadow-civic'
                : 'text-ink-primary hover:bg-subtle'
            }`
          }
        >
          <span className="flex items-center gap-3">
            <Icon className="h-4 w-4" />
            {t(labelKey)}
          </span>
          {to === '/officer/notifications' && unreadCount > 0 && (
            <span className="rounded-full bg-red-600 px-2 py-0.5 text-[11px] font-bold text-white">
              {unreadCount}
            </span>
          )}
        </NavLink>
      ))}
    </nav>
  );

  return (
    <div className="min-h-screen bg-canvas text-ink-primary">
      <div className="flex min-h-screen">
        <aside className="hidden w-64 shrink-0 flex-col border-r border-border bg-surface shadow-civic lg:flex">
          <div className="dawn-accent-bar h-1 w-full" />
          <div className="border-b border-border px-4 py-4">
            <Link to="/officer" className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-civic bg-navy-800 text-marigold-200 ring-1 ring-marigold-500/30">
                <Building2 className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <p className="truncate font-display text-sm font-bold text-navy-900">{t('nav.officerDesk')}</p>
                <p className="truncate text-xs font-semibold text-marigold-700">
                  {loc?.village_name || `LGD ${user?.villageId}`}
                </p>
              </div>
            </Link>
          </div>

          <div className="flex-1 overflow-y-auto">{renderNavLinks()}</div>

          <div className="border-t border-border p-3">
            <div className="mb-2.5 rounded-civic bg-canvas px-3 py-2">
              <p className="truncate text-xs font-semibold text-navy-900">{user?.name}</p>
              <p className="truncate text-[11px] text-ink-secondary">
                LGD {user?.villageId} {loc ? `· ${loc.subdistrict_name}` : ''}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setLogoutOpen(true)}
              className="flex min-h-[42px] w-full items-center justify-center gap-2 rounded-civic border border-border bg-surface text-xs font-semibold text-ink-secondary transition hover:bg-red-50 hover:text-red-700"
            >
              <LogOut className="h-4 w-4" />
              {t('common.logout')}
            </button>
          </div>
        </aside>

        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-30 border-b border-border bg-surface shadow-civic">
            <div className="dawn-accent-bar h-1 w-full lg:hidden" />
            <div className="flex items-center justify-between gap-3 px-4 py-3 sm:px-6">
              <div className="flex min-w-0 items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setDrawerOpen(true)}
                  aria-label="Open navigation menu"
                  className="flex h-10 w-10 items-center justify-center rounded-civic border border-border bg-canvas text-navy-900 lg:hidden"
                >
                  <Menu className="h-5 w-5" />
                </button>
                <div className="min-w-0">
                  <p className="truncate font-display text-sm font-bold text-navy-900">
                    {loc?.village_name || `Village ${user?.villageId}`}
                  </p>
                  <p className="truncate text-xs text-ink-secondary">
                    {loc ? `${loc.subdistrict_name}, ${loc.district_name}, ${loc.state_name}` : t('nav.officerDesk')}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <LanguageSwitcher compact />
                <Link
                  to="/officer/notifications"
                  aria-label={t('nav.notifications')}
                  className="relative flex h-10 w-10 items-center justify-center rounded-civic border border-border bg-canvas text-navy-900 hover:bg-subtle"
                >
                  <Bell className="h-4 w-4" />
                  {unreadCount > 0 && (
                    <span className="absolute -right-1 -top-1 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-bold text-white">
                      {unreadCount}
                    </span>
                  )}
                </Link>
              </div>
            </div>
          </header>

          <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6">{children}</main>
        </div>
      </div>

      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex bg-navy-900/50 lg:hidden" role="dialog" aria-modal="true">
          <div className="flex h-full w-72 max-w-[85vw] flex-col bg-surface shadow-xl">
            <div className="flex items-center justify-between border-b border-border px-4 py-3.5">
              <div>
                <p className="font-display text-sm font-bold text-navy-900">{t('nav.officerDesk')}</p>
                <p className="text-xs text-civicGreen-700">{loc?.village_name || user?.villageId}</p>
              </div>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label={t('common.close')}
                className="flex h-9 w-9 items-center justify-center rounded-civic text-ink-secondary hover:bg-subtle"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto">{renderNavLinks(() => setDrawerOpen(false))}</div>
            <div className="border-t border-border p-3">
              <button
                type="button"
                onClick={() => {
                  setDrawerOpen(false);
                  setLogoutOpen(true);
                }}
                className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-civic border border-red-200 bg-red-50 text-sm font-semibold text-red-700"
              >
                <LogOut className="h-4 w-4" />
                {t('common.logout')}
              </button>
            </div>
          </div>
          <div className="flex-1" onClick={() => setDrawerOpen(false)} />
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
