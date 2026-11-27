import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ShieldCheck } from 'lucide-react';
import { PublicLayout } from '../../components/layout/PublicLayout';
import { Card } from '../../components/ui/Card';
import { Input } from '../../components/ui/Input';
import { Button } from '../../components/ui/Button';
import { getApiErrorMessage } from '../../lib/api';
import { useAuth } from '../../app/AuthContext';

const adminLoginSchema = z.object({
  phone: z.string().trim().regex(/^[6-9]\d{9}$/, 'Enter administrator mobile number.'),
  password: z.string().min(6, 'Enter administrator password.')
});

export function AdminLoginPage() {
  const navigate = useNavigate();
  const { login } = useAuth();
  const [serverError, setServerError] = useState('');

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting }
  } = useForm({ resolver: zodResolver(adminLoginSchema) });

  const onSubmit = async (values) => {
    setServerError('');
    try {
      await login({ phone: values.phone, password: values.password, expectedRole: 'super_admin' });
      navigate('/admin/requests');
    } catch (err) {
      setServerError(getApiErrorMessage(err, 'Invalid Super Admin credentials.'));
    }
  };

  return (
    <PublicLayout showAuthLinks={false}>
      <div className="mx-auto max-w-md px-4 py-12 sm:px-6">
        <Card padding="p-6 sm:p-8">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-civic bg-navy-900 text-white">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <h1 className="font-display text-lg font-bold text-navy-900">Restricted Administration</h1>
              <p className="text-xs text-ink-secondary">Super Admin Officer Verification Portal</p>
            </div>
          </div>

          {serverError && (
            <div className="mt-4 rounded-civic border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-800">
              {serverError}
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4" noValidate>
            <Input
              label="Administrator Mobile"
              type="tel"
              inputMode="numeric"
              maxLength={10}
              placeholder="Seeded Super Admin phone"
              error={errors.phone?.message}
              {...register('phone')}
            />
            <Input
              label="Password"
              type="password"
              placeholder="Enter password"
              error={errors.password?.message}
              {...register('password')}
            />
            <Button type="submit" fullWidth size="lg" disabled={isSubmitting}>
              {isSubmitting ? 'Signing In...' : 'Sign In to Verification Desk'}
            </Button>
          </form>
        </Card>
      </div>
    </PublicLayout>
  );
}
