import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Building2 } from 'lucide-react';
import { LanguageSwitcher } from '../navigation/LanguageSwitcher';

export function PublicLayout({ children, showAuthLinks = true }) {
  const { t } = useTranslation();

  return (
    <div className="flex min-h-screen flex-col bg-canvas text-ink-primary">
      <header className="sticky top-0 z-30 border-b border-border bg-surface/95 shadow-civic backdrop-blur-sm">
        <div className="dawn-accent-bar h-1 w-full" />
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-civic bg-navy-800 text-marigold-200 ring-1 ring-marigold-500/30">
              <Building2 className="h-5 w-5" />
            </div>
            <div>
              <p className="font-display text-sm font-bold leading-tight text-navy-900 sm:text-base">
                {t('app.brand')}
              </p>
              <p className="text-[11px] font-medium text-ink-secondary">{t('app.subtitle')}</p>
            </div>
          </Link>

          <div className="flex items-center gap-2 sm:gap-3">
            <div className="hidden sm:block">
              <LanguageSwitcher />
            </div>
            <div className="sm:hidden">
              <LanguageSwitcher compact />
            </div>
            {showAuthLinks && (
              <Link
                to="/login"
                className="inline-flex min-h-[38px] items-center rounded-civic border border-border bg-surface px-3.5 text-xs font-semibold text-navy-900 transition hover:bg-subtle sm:text-sm"
              >
                {t('common.signIn')}
              </Link>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1">{children}</main>

      <footer className="border-t border-border bg-surface py-6">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-3 px-4 text-xs text-ink-secondary sm:flex-row sm:items-center sm:px-6">
          <p>{t('app.footer')}</p>
          <div className="flex items-center gap-4">
            <span>English · हिन्दी · ಕನ್ನಡ</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
