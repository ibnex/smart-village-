import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  ArrowRight,
  BarChart3,
  CheckCircle2,
  ClipboardCheck,
  FolderKanban,
  Lock,
  MapPin,
  ShieldCheck
} from 'lucide-react';
import { PublicLayout } from '../../components/layout/PublicLayout';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { CivicDawnBackdrop } from '../../components/ui/CivicDawnBackdrop';

export function LandingPage() {
  const { t } = useTranslation();

  const pillars = [
    { icon: BarChart3, iconBg: 'bg-navy-50 text-navy-800', title: t('landing.pillar1Title'), body: t('landing.pillar1Body') },
    { icon: FolderKanban, iconBg: 'bg-marigold-50 text-marigold-700', title: t('landing.pillar2Title'), body: t('landing.pillar2Body') },
    { icon: ClipboardCheck, iconBg: 'bg-civicGreen-50 text-civicGreen-700', title: t('landing.pillar3Title'), body: t('landing.pillar3Body') }
  ];

  const steps = [
    { step: '01', title: t('landing.step1Title'), desc: t('landing.step1Desc') },
    { step: '02', title: t('landing.step2Title'), desc: t('landing.step2Desc') },
    { step: '03', title: t('landing.step3Title'), desc: t('landing.step3Desc') }
  ];

  return (
    <PublicLayout>
      <section className="bg-dawn-hero relative overflow-hidden border-b border-navy-800 text-white">
        <CivicDawnBackdrop className="absolute bottom-0 right-0 h-56 w-[560px] opacity-80 sm:h-64 sm:w-[680px]" />

        <div className="relative mx-auto grid max-w-6xl grid-cols-1 gap-8 px-4 py-12 sm:px-6 lg:grid-cols-12 lg:items-center lg:py-16">
          <div className="lg:col-span-7">
            <div className="inline-flex items-center gap-2 rounded-full border border-marigold-500/40 bg-marigold-500/15 px-3 py-1 text-xs font-semibold text-marigold-100">
              <MapPin className="h-3.5 w-3.5 text-marigold-200" />
              {t('app.lgdBadge')}
            </div>

            <h1 className="mt-4 font-display text-3xl font-extrabold tracking-tight text-white sm:text-4xl lg:text-[40px] lg:leading-[1.18]">
              {t('landing.heroTitle')}
            </h1>

            <p className="mt-4 max-w-2xl text-sm leading-relaxed text-navy-100 sm:text-base">
              {t('landing.heroDesc')}
            </p>

            <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:items-center">
              <Link to="/roles" className="w-full sm:w-auto">
                <Button variant="marigold" size="lg" fullWidth>
                  {t('common.getStarted')}
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <Link to="/login" className="w-full sm:w-auto">
                <Button
                  variant="secondary"
                  size="lg"
                  fullWidth
                  className="border-white/25 bg-white/10 text-white hover:bg-white/20"
                >
                  {t('landing.signInAccount')}
                </Button>
              </Link>
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-navy-100">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-civicGreen-100" />
                {t('landing.trustVillagePrivacy')}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Lock className="h-4 w-4 text-marigold-200" />
                {t('landing.trustPrivateIsolated')}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="h-4 w-4 text-navy-200" />
                {t('landing.trustVerifiedOfficers')}
              </span>
            </div>
          </div>

          <div className="lg:col-span-5">
            <Card className="border-white/15 bg-surface/95 text-ink-primary shadow-civic-md backdrop-blur-sm" padding="p-6">
              <p className="text-xs font-bold uppercase tracking-wider text-marigold-700">
                {t('landing.howItWorks')}
              </p>
              <ol className="mt-4 space-y-3.5">
                {steps.map((item) => (
                  <li key={item.step} className="flex items-start gap-3.5 rounded-civic border border-border bg-canvas/70 p-3.5">
                    <span className="tabular-nums flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-marigold-100 font-display text-xs font-extrabold text-marigold-700">
                      {item.step}
                    </span>
                    <div>
                      <p className="font-display text-sm font-bold text-navy-900">{item.title}</p>
                      <p className="mt-0.5 text-xs leading-relaxed text-ink-secondary">{item.desc}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </Card>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <div className="max-w-2xl">
          <p className="text-xs font-bold uppercase tracking-wider text-marigold-700">
            {t('landing.coreServices')}
          </p>
          <h2 className="mt-1 font-display text-2xl font-bold text-navy-900">{t('landing.coreHeading')}</h2>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-5 md:grid-cols-3">
          {pillars.map(({ icon: Icon, iconBg, title, body }) => (
            <Card key={title} padding="p-6" className="transition hover:border-marigold-500/60 hover:shadow-civic-md">
              <div className={`flex h-10 w-10 items-center justify-center rounded-civic ${iconBg}`}>
                <Icon className="h-5 w-5" />
              </div>
              <h3 className="mt-4 font-display text-base font-bold text-navy-900">{title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-ink-secondary">{body}</p>
            </Card>
          ))}
        </div>
      </section>
    </PublicLayout>
  );
}
