import { CheckCircle2, Globe } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { CitizenLayout } from '../../components/layout/CitizenLayout';
import { OfficerLayout } from '../../components/layout/OfficerLayout';
import { PageHeader } from '../../components/ui/States';
import { Card } from '../../components/ui/Card';
import { LANGUAGES } from '../../lib/constants';
import { useAuth } from '../../app/AuthContext';

export function LanguagePreferencesPage({ role = 'citizen' }) {
  const { i18n, t } = useTranslation();
  const { changeLanguage } = useAuth();
  const Layout = role === 'officer' ? OfficerLayout : CitizenLayout;
  const active = i18n.language || 'en';

  return (
    <Layout>
      <PageHeader
        eyebrow="Display Preferences"
        title={t('nav.languagePrefs')}
        description="Switch languages immediately without logging out. Your preference is saved to your account."
      />

      <div className="grid max-w-2xl grid-cols-1 gap-3.5 sm:grid-cols-3">
        {LANGUAGES.map((lang) => {
          const isSelected = active === lang.code;
          return (
            <button
              key={lang.code}
              type="button"
              onClick={() => changeLanguage(lang.code)}
              className={`flex min-h-[108px] flex-col items-start justify-between rounded-civic border p-4 text-left transition ${
                isSelected ? 'border-navy-900 bg-navy-900 text-white' : 'border-border bg-surface text-ink-primary hover:border-navy-700'
              }`}
            >
              <div className="flex w-full items-center justify-between">
                <Globe className={`h-4 w-4 ${isSelected ? 'text-civicGreen-100' : 'text-ink-secondary'}`} />
                {isSelected && <CheckCircle2 className="h-4 w-4 text-civicGreen-100" />}
              </div>
              <div>
                <p className="font-display text-lg font-bold">{lang.nativeLabel}</p>
                <p className={`text-xs ${isSelected ? 'text-navy-200' : 'text-ink-secondary'}`}>{lang.label}</p>
              </div>
            </button>
          );
        })}
      </div>

      <Card className="mt-6 max-w-2xl">
        <p className="text-xs font-semibold uppercase tracking-wider text-civicTeal-700">Live Script Preview</p>
        <p className="mt-2 font-display text-lg font-bold text-navy-900">{t('app.title')}</p>
        <p className="mt-1 text-sm text-ink-secondary">{t('app.tagline')}</p>
      </Card>
    </Layout>
  );
}
