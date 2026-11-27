import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowRight, CheckCircle2, Home, Hospital, Info, School, Users } from 'lucide-react';
import { Card } from '../ui/Card';

const formatCount = (val) => (typeof val === 'number' ? val.toLocaleString('en-IN') : '—');

export function VillageAtAGlanceSection({ village, statistics, role = 'citizen' }) {
  const { t } = useTranslation();
  const fields = statistics?.fields || {};
  const derived = statistics?.derived || {};

  const pop = fields.totalPopulation?.currentValue ?? null;
  const households = fields.totalHouseholds?.currentValue ?? null;
  const male = fields.malePopulation?.currentValue ?? null;
  const female = fields.femalePopulation?.currentValue ?? null;
  const schools = fields.schoolsCount?.currentValue ?? null;
  const hospitals = fields.hospitalsCount?.currentValue ?? null;

  const isOfficer = role === 'officer';
  const statsPath = isOfficer ? '/officer/statistics' : '/citizen/statistics';
  const facilitiesPath = isOfficer ? '/officer/statistics' : '/citizen/facilities';

  const hasGenderBreakdown = typeof male === 'number' && typeof female === 'number' && male + female > 0;
  const malePct = hasGenderBreakdown ? Number(((male / (male + female)) * 100).toFixed(1)) : null;
  const femalePct = hasGenderBreakdown ? Number((100 - malePct).toFixed(1)) : null;

  const kpiCards = [
    {
      key: 'totalPopulation',
      label: t('enums.statFields.totalPopulation'),
      value: formatCount(pop),
      sub:
        hasGenderBreakdown
          ? `${t('dashboard.maleShort')}: ${formatCount(male)} · ${t('dashboard.femaleShort')}: ${formatCount(female)}`
          : t('dashboard.notRecorded'),
      isCorrected: Boolean(fields.totalPopulation?.isCorrected),
      icon: Users,
      iconBg: 'bg-navy-50 text-navy-800',
      topAccent: 'border-t-navy-800',
      borderAccent: 'hover:border-navy-700',
      to: statsPath
    },
    {
      key: 'totalHouseholds',
      label: t('enums.statFields.totalHouseholds'),
      value: formatCount(households),
      sub:
        typeof derived.averageHouseholdSize === 'number'
          ? t('dashboard.avgHouseholdSub', { size: derived.averageHouseholdSize })
          : t('dashboard.notRecorded'),
      isCorrected: Boolean(fields.totalHouseholds?.isCorrected),
      icon: Home,
      iconBg: 'bg-marigold-50 text-marigold-700',
      topAccent: 'border-t-marigold-600',
      borderAccent: 'hover:border-marigold-600',
      to: statsPath
    },
    {
      key: 'schoolsCount',
      label: t('enums.statFields.schoolsCount'),
      value: formatCount(schools),
      sub:
        typeof schools === 'number'
          ? t('dashboard.schoolsSub')
          : t('dashboard.notRecorded'),
      isCorrected: Boolean(fields.schoolsCount?.isCorrected),
      icon: School,
      iconBg: 'bg-civicGreen-50 text-civicGreen-700',
      topAccent: 'border-t-civicGreen-700',
      borderAccent: 'hover:border-civicGreen-700',
      to: facilitiesPath
    },
    {
      key: 'hospitalsCount',
      label: t('enums.statFields.hospitalsCount'),
      value: formatCount(hospitals),
      sub:
        typeof hospitals === 'number'
          ? t('dashboard.hospitalsSub')
          : t('dashboard.notRecorded'),
      isCorrected: Boolean(fields.hospitalsCount?.isCorrected),
      icon: Hospital,
      iconBg: 'bg-civicTeal-50 text-civicTeal-700',
      topAccent: 'border-t-civicTeal-700',
      borderAccent: 'hover:border-civicTeal-700',
      to: facilitiesPath
    }
  ];

  return (
    <section aria-label={t('dashboard.villageAtAGlance')} className="mt-6">
      <div className="mb-3 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="font-display text-base font-bold text-navy-900 sm:text-lg">
              {t('dashboard.villageAtAGlance')}
            </h2>
            {statistics?.hasBaselineData ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-civicGreen-50 px-2.5 py-0.5 text-[11px] font-semibold text-civicGreen-700">
                <CheckCircle2 className="h-3 w-3" />
                {t('dashboard.officialBaselineBadge')}
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 rounded-full bg-subtle px-2.5 py-0.5 text-[11px] font-semibold text-ink-secondary">
                {t('dashboard.baselinePendingBadge')}
              </span>
            )}
          </div>
          <p className="mt-0.5 text-xs text-ink-secondary">
            {village.village_name}, {village.subdistrict_name}, {village.district_name}, {village.state_name} · LGD {village.village_code}
          </p>
        </div>

        <Link
          to={statsPath}
          className="inline-flex items-center gap-1 self-start text-xs font-semibold text-civicTeal-700 hover:underline sm:self-auto"
        >
          {isOfficer ? t('dashboard.manageStatsCta') : t('dashboard.fullStatsCta')}
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 xl:grid-cols-4">
        {kpiCards.map(({ key, label, value, sub, isCorrected, icon: Icon, iconBg, topAccent, borderAccent, to }) => (
          <Link
            key={key}
            to={to}
            className={`group flex flex-col justify-between rounded-civic border border-t-2 border-border bg-surface p-4 shadow-civic transition hover:-translate-y-0.5 hover:shadow-civic-md ${topAccent} ${borderAccent}`}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="text-xs font-semibold text-ink-secondary">{label}</p>
                {isCorrected && (
                  <span className="mt-1 inline-block rounded-full bg-marigold-100 px-2 py-0.5 text-[10px] font-bold text-marigold-700">
                    {t('dashboard.officerVerified')}
                  </span>
                )}
              </div>
              <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-civic ${iconBg}`}>
                <Icon className="h-4 w-4" />
              </div>
            </div>

            <div className="mt-3">
              <p className="tabular-nums font-display text-3xl font-extrabold tracking-tight text-navy-900">
                {value}
              </p>
              <p className="mt-1 text-xs text-ink-secondary group-hover:text-navy-800">{sub}</p>
            </div>
          </Link>
        ))}
      </div>

      {hasGenderBreakdown ? (
        <Card padding="p-4" className="mt-3 sm:mt-4">
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            <div>
              <p className="text-[11px] font-medium uppercase tracking-wider text-ink-muted">
                {t('enums.statFields.malePopulation')}
              </p>
              <p className="tabular-nums mt-1 font-display text-lg font-bold text-navy-900">
                {formatCount(male)}{' '}
                <span className="text-xs font-semibold text-navy-700">({malePct}%)</span>
              </p>
            </div>
            <div>
              <p className="text-[11px] font-medium uppercase tracking-wider text-ink-muted">
                {t('enums.statFields.femalePopulation')}
              </p>
              <p className="tabular-nums mt-1 font-display text-lg font-bold text-navy-900">
                {formatCount(female)}{' '}
                <span className="text-xs font-semibold text-marigold-700">({femalePct}%)</span>
              </p>
            </div>
            <div>
              <p className="text-[11px] font-medium uppercase tracking-wider text-ink-muted">
                {t('dashboard.sexRatio')}
              </p>
              <p className="tabular-nums mt-1 font-display text-lg font-bold text-navy-900">
                {derived.sexRatio ?? '—'}{' '}
                <span className="text-xs font-normal text-ink-secondary">/ 1,000</span>
              </p>
            </div>
            <div>
              <p className="text-[11px] font-medium uppercase tracking-wider text-ink-muted">
                {t('dashboard.avgHouseholdSize')}
              </p>
              <p className="tabular-nums mt-1 font-display text-lg font-bold text-navy-900">
                {derived.averageHouseholdSize ?? '—'}{' '}
                <span className="text-xs font-normal text-ink-secondary">{t('dashboard.personsUnit')}</span>
              </p>
            </div>
          </div>

          <div className="mt-3.5">
            <div className="flex h-2 w-full overflow-hidden rounded-full bg-subtle">
              <div
                className="h-full bg-navy-800 transition-all"
                style={{ width: `${malePct}%` }}
                title={`${t('enums.statFields.malePopulation')}: ${malePct}%`}
              />
              <div
                className="h-full bg-marigold-500 transition-all"
                style={{ width: `${femalePct}%` }}
                title={`${t('enums.statFields.femalePopulation')}: ${femalePct}%`}
              />
            </div>
            <div className="mt-1.5 flex items-center justify-between text-[11px] text-ink-secondary">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-navy-800" />
                {t('enums.statFields.malePopulation')} ({malePct}%)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-marigold-500" />
                {t('enums.statFields.femalePopulation')} ({femalePct}%)
              </span>
            </div>
          </div>
        </Card>
      ) : !statistics?.hasAnyData ? (
        <div className="mt-3 flex items-start gap-2.5 rounded-civic border border-border bg-surface p-3.5 text-xs text-ink-secondary">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-civicTeal-700" />
          <p>
            {isOfficer
              ? t('dashboard.noStatsOfficerNote')
              : t('dashboard.noStatsCitizenNote')}
          </p>
        </div>
      ) : null}
    </section>
  );
}
