import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, ArrowRight, BadgeCheck, Users } from 'lucide-react';
import { PublicLayout } from '../../components/layout/PublicLayout';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';

export function RoleSelectionPage() {
  const { t } = useTranslation();

  return (
    <PublicLayout>
      <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink-secondary hover:text-navy-900"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          {t('common.back')}
        </Link>

        <div className="mt-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-civicTeal-700">
            {t('roles.eyebrow')}
          </p>
          <h1 className="mt-1 font-display text-2xl font-bold text-navy-900 sm:text-3xl">
            {t('roles.title')}
          </h1>
          <p className="mt-1.5 text-sm text-ink-secondary">{t('roles.subtitle')}</p>
        </div>

        {/* Strictly ONLY two public roles: Citizen and Village Officer */}
        <div className="mt-7 grid grid-cols-1 gap-5 md:grid-cols-2">
          <Card padding="p-6" className="flex flex-col justify-between">
            <div>
              <div className="flex h-11 w-11 items-center justify-center rounded-civic bg-civicGreen-50 text-civicGreen-700">
                <Users className="h-6 w-6" />
              </div>
              <h2 className="mt-4 font-display text-xl font-bold text-navy-900">{t('roles.citizenTitle')}</h2>
              <p className="mt-2 text-sm leading-relaxed text-ink-secondary">{t('roles.citizenDesc')}</p>
            </div>

            <div className="mt-6">
              <Link to="/register/citizen">
                <Button variant="green" fullWidth>
                  {t('roles.citizenCta')}
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
            </div>
          </Card>

          <Card padding="p-6" className="flex flex-col justify-between">
            <div>
              <div className="flex h-11 w-11 items-center justify-center rounded-civic bg-navy-50 text-navy-900">
                <BadgeCheck className="h-6 w-6" />
              </div>
              <h2 className="mt-4 font-display text-xl font-bold text-navy-900">{t('roles.officerTitle')}</h2>
              <p className="mt-2 text-sm leading-relaxed text-ink-secondary">{t('roles.officerDesc')}</p>
            </div>

            <div className="mt-6">
              <Link to="/register/officer">
                <Button variant="primary" fullWidth>
                  {t('roles.officerCta')}
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
            </div>
          </Card>
        </div>

        <p className="mt-6 text-center text-sm text-ink-secondary">
          {t('roles.alreadyRegistered')}{' '}
          <Link to="/login" className="font-semibold text-navy-900 underline underline-offset-4">
            {t('roles.signInHere')}
          </Link>
        </p>
      </div>
    </PublicLayout>
  );
}
