import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { BadgeCheck, HelpCircle, LogIn, Users } from 'lucide-react';
import { PublicLayout } from '../../components/layout/PublicLayout';
import { Card } from '../../components/ui/Card';
import { Input } from '../../components/ui/Input';
import { Button } from '../../components/ui/Button';
import { Modal } from '../../components/ui/Modal';
import { getApiErrorMessage } from '../../lib/api';
import { useAuth } from '../../app/AuthContext';

const loginSchema = z.object({
  phone: z.string().trim().regex(/^[6-9]\d{9}$/, 'Enter a valid 10-digit mobile number.'),
  password: z.string().min(6, 'Enter your password.')
});

export function LoginPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { login } = useAuth();
  const [selectedRole, setSelectedRole] = useState('citizen');
  const [serverError, setServerError] = useState('');
  const [recoveryInfoOpen, setRecoveryInfoOpen] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting }
  } = useForm({ resolver: zodResolver(loginSchema) });

  const onSubmit = async (values) => {
    setServerError('');
    try {
      const user = await login({
        phone: values.phone,
        password: values.password,
        expectedRole: selectedRole
      });
      if (user.role === 'citizen') navigate('/citizen');
      else if (user.role === 'officer') {
        navigate(user.accountStatus === 'approved' ? '/officer' : '/officer/status');
      }
    } catch (err) {
      setServerError(getApiErrorMessage(err, 'Invalid mobile number or password.'));
    }
  };

  return (
    <PublicLayout showAuthLinks={false}>
      <div className="mx-auto max-w-md px-4 py-10 sm:px-6">
        <Card padding="p-6 sm:p-8">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-civic bg-navy-900 text-white">
              <LogIn className="h-5 w-5" />
            </div>
            <div>
              <h1 className="font-display text-xl font-bold text-navy-900">{t('auth.signInTitle')}</h1>
              <p className="text-xs text-ink-secondary">{t('auth.signInSubtitle')}</p>
            </div>
          </div>

          <div className="mt-6 grid grid-cols-2 gap-2 rounded-civic border border-border bg-canvas p-1">
            <button
              type="button"
              onClick={() => setSelectedRole('citizen')}
              className={`flex min-h-[42px] items-center justify-center gap-1.5 rounded px-3 text-xs font-semibold transition ${
                selectedRole === 'citizen' ? 'bg-navy-900 text-white' : 'text-ink-secondary hover:text-ink-primary'
              }`}
            >
              <Users className="h-4 w-4" />
              {t('roles.citizenTitle')}
            </button>
            <button
              type="button"
              onClick={() => setSelectedRole('officer')}
              className={`flex min-h-[42px] items-center justify-center gap-1.5 rounded px-3 text-xs font-semibold transition ${
                selectedRole === 'officer' ? 'bg-navy-900 text-white' : 'text-ink-secondary hover:text-ink-primary'
              }`}
            >
              <BadgeCheck className="h-4 w-4" />
              {t('roles.officerTitle')}
            </button>
          </div>

          {serverError && (
            <div className="mt-4 rounded-civic border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-800">
              {serverError}
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} className="mt-5 space-y-4" noValidate>
            <Input
              label={t('auth.mobileLabel')}
              type="tel"
              inputMode="numeric"
              maxLength={10}
              placeholder={t('auth.mobilePlaceholder')}
              error={errors.phone?.message}
              {...register('phone')}
            />
            <Input
              label={t('auth.passwordLabel')}
              type="password"
              placeholder={t('auth.passwordPlaceholder')}
              error={errors.password?.message}
              {...register('password')}
            />

            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setRecoveryInfoOpen(true)}
                className="inline-flex items-center gap-1 text-xs font-medium text-civicTeal-700 hover:underline"
              >
                <HelpCircle className="h-3.5 w-3.5" />
                {t('auth.forgotPassword')}
              </button>
            </div>

            <Button type="submit" size="lg" fullWidth disabled={isSubmitting}>
              {isSubmitting
                ? t('common.loading')
                : selectedRole === 'citizen'
                  ? t('auth.signInAsCitizen')
                  : t('auth.signInAsOfficer')}
            </Button>
          </form>

          <p className="mt-5 text-center text-xs text-ink-secondary">
            {t('auth.newAccount')}{' '}
            <Link to="/roles" className="font-semibold text-navy-900 underline">
              {t('auth.createAccount')}
            </Link>
          </p>
        </Card>
      </div>

      <Modal
        open={recoveryInfoOpen}
        onClose={() => setRecoveryInfoOpen(false)}
        title="Password Recovery Notice"
        maxWidth="max-w-md"
        footer={<Button onClick={() => setRecoveryInfoOpen(false)}>Understood</Button>}
      >
        <p className="text-sm leading-relaxed text-ink-secondary">
          Self-service SMS/OTP password reset is not enabled in Version 1. A verified password recovery flow will be enabled once the recovery policy is finalized.
        </p>
      </Modal>
    </PublicLayout>
  );
}
