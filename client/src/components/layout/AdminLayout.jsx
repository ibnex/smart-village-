import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ShieldCheck, LogOut } from 'lucide-react';
import { LanguageSwitcher } from '../navigation/LanguageSwitcher';
import { LogoutConfirmModal } from '../ui/Modal';
import { useAuth } from '../../app/AuthContext';

export function AdminLayout({ children }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const [logoutOpen, setLogoutOpen] = useState(false);

  const handleLogout = async () => {
    setLogoutOpen(false);
    await logout();
    navigate('/');
  };

  return (
    <div className="min-h-screen bg-canvas text-ink-primary">
      <header className="sticky top-0 z-30 border-b border-navy-700 bg-navy-900 text-white shadow-civic">
        <div className="dawn-accent-bar h-1 w-full" />
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-civic bg-white/10 ring-1 ring-marigold-500/40">
              <ShieldCheck className="h-5 w-5 text-marigold-200" />
            </div>
            <div>
              <p className="font-display text-sm font-bold leading-tight">{t('nav.adminDesk')}</p>
              <p className="text-[11px] text-navy-200">{t('nav.adminSubtitle')}</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <LanguageSwitcher compact />
            <button
              type="button"
              onClick={() => setLogoutOpen(true)}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-civic border border-white/20 bg-white/10 px-3 text-xs font-semibold text-white hover:bg-white/20"
            >
              <LogOut className="h-4 w-4" />
              {t('common.logout')}
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-6 sm:px-6">{children}</main>

      <LogoutConfirmModal
        open={logoutOpen}
        onClose={() => setLogoutOpen(false)}
        onConfirm={handleLogout}
        userName={user?.name}
      />
    </div>
  );
}
