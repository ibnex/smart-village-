import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { CheckCircle2, KeyRound, MapPin, Phone, ShieldCheck, User } from 'lucide-react';
import { CitizenLayout } from '../../components/layout/CitizenLayout';
import { OfficerLayout } from '../../components/layout/OfficerLayout';
import { PageHeader } from '../../components/ui/States';
import { Card, CardHeader } from '../../components/ui/Card';
import { Input } from '../../components/ui/Input';
import { Button } from '../../components/ui/Button';
import { useAuth } from '../../app/AuthContext';
import { api, getApiErrorMessage, setAccessToken } from '../../lib/api';

const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, 'Current password is required.'),
    newPassword: z.string().min(8, 'New password must be at least 8 characters.').max(128),
    confirmNewPassword: z.string()
  })
  .refine((d) => d.newPassword === d.confirmNewPassword, {
    path: ['confirmNewPassword'],
    message: 'New passwords do not match.'
  })
  .refine((d) => d.newPassword !== d.currentPassword, {
    path: ['newPassword'],
    message: 'New password must be different from your current password.'
  });

export function AccountSecurityPage({ role = 'citizen' }) {
  const { t } = useTranslation();
  const { user, refreshUser } = useAuth();
  const Layout = role === 'officer' ? OfficerLayout : CitizenLayout;

  const [serverError, setServerError] = useState('');
  const [savedMessage, setSavedMessage] = useState('');

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting }
  } = useForm({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: { currentPassword: '', newPassword: '', confirmNewPassword: '' }
  });

  const onSubmit = async (values) => {
    setServerError('');
    setSavedMessage('');
    try {
      const res = await api.patch('/auth/me/password', values);
      const nextToken = res.data?.data?.accessToken;
      if (nextToken) setAccessToken(nextToken);
      await refreshUser?.();
      reset();
      setSavedMessage(t('account.passwordUpdated'));
    } catch (err) {
      setServerError(getApiErrorMessage(err, 'Unable to update password.'));
    }
  };

  const loc = user?.village;

  return (
    <Layout>
      <PageHeader
        eyebrow={t('account.eyebrow')}
        title={t('account.title')}
        description={t('account.description')}
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-5">
          <CardHeader title={t('account.profileTitle')} subtitle={t('account.profileSubtitle')} />
          <dl className="mt-4 space-y-3 text-sm">
            <div className="flex items-start gap-3 rounded-civic border border-border bg-canvas/70 p-3">
              <User className="mt-0.5 h-4 w-4 shrink-0 text-navy-800" />
              <div>
                <dt className="text-xs text-ink-secondary">{t('account.fullName')}</dt>
                <dd className="font-semibold text-navy-900">{user?.name}</dd>
              </div>
            </div>
            <div className="flex items-start gap-3 rounded-civic border border-border bg-canvas/70 p-3">
              <Phone className="mt-0.5 h-4 w-4 shrink-0 text-navy-800" />
              <div>
                <dt className="text-xs text-ink-secondary">{t('auth.mobileLabel')}</dt>
                <dd className="tabular-nums font-semibold text-navy-900">{user?.phone}</dd>
              </div>
            </div>
            <div className="flex items-start gap-3 rounded-civic border border-border bg-canvas/70 p-3">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-civicGreen-700" />
              <div>
                <dt className="text-xs text-ink-secondary">{t('account.roleLabel')}</dt>
                <dd className="font-semibold text-navy-900">
                  {role === 'officer' ? t('roles.officerTitle') : t('roles.citizenTitle')}
                </dd>
              </div>
            </div>
            {loc && (
              <div className="flex items-start gap-3 rounded-civic border border-border bg-canvas/70 p-3">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-marigold-700" />
                <div>
                  <dt className="text-xs text-ink-secondary">{t('auth.village')}</dt>
                  <dd className="font-semibold text-navy-900">{loc.village_name}</dd>
                  <dd className="text-xs text-ink-secondary">
                    {loc.subdistrict_name}, {loc.district_name}, {loc.state_name} · LGD {loc.village_code}
                  </dd>
                </div>
              </div>
            )}
          </dl>
        </Card>

        <Card className="lg:col-span-7">
          <CardHeader
            title={t('account.changePasswordTitle')}
            subtitle={t('account.changePasswordSubtitle')}
          />

          {serverError && (
            <div className="mt-4 rounded-civic border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-800">
              {serverError}
            </div>
          )}

          {savedMessage && (
            <div className="mt-4 flex items-center gap-2 rounded-civic border border-civicGreen-100 bg-civicGreen-50 px-4 py-3 text-xs font-semibold text-civicGreen-700">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              {savedMessage}
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} className="mt-5 space-y-4" noValidate>
            <Input
              label={t('account.currentPassword')}
              type="password"
              placeholder={t('account.currentPasswordPlaceholder')}
              error={errors.currentPassword?.message}
              {...register('currentPassword')}
            />
            <Input
              label={t('account.newPassword')}
              type="password"
              placeholder={t('account.newPasswordPlaceholder')}
              error={errors.newPassword?.message}
              {...register('newPassword')}
            />
            <Input
              label={t('account.confirmNewPassword')}
              type="password"
              placeholder={t('account.confirmNewPasswordPlaceholder')}
              error={errors.confirmNewPassword?.message}
              {...register('confirmNewPassword')}
            />
            <div className="pt-2">
              <Button type="submit" variant="primary" size="lg" disabled={isSubmitting}>
                <KeyRound className="h-4 w-4" />
                {isSubmitting ? t('common.loading') : t('account.updatePasswordCta')}
              </Button>
            </div>
          </form>
        </Card>
      </div>
    </Layout>
  );
}
