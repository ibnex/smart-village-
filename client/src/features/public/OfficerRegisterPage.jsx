import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ArrowLeft, BadgeCheck, Info } from 'lucide-react';
import { PublicLayout } from '../../components/layout/PublicLayout';
import { Card } from '../../components/ui/Card';
import { Input, Select } from '../../components/ui/Input';
import { Button } from '../../components/ui/Button';
import { LocationCascader } from '../../components/domain/LocationCascader';
import { LANGUAGES } from '../../lib/constants';
import { getApiErrorMessage } from '../../lib/api';
import { useAuth } from '../../app/AuthContext';

const officerSchema = z
  .object({
    name: z.string().trim().min(2, 'Enter your full official name.'),
    phone: z.string().trim().regex(/^[6-9]\d{9}$/, 'Enter a valid 10-digit Indian mobile number.'),
    password: z.string().min(8, 'Password must be at least 8 characters.'),
    confirmPassword: z.string(),
    preferredLanguage: z.enum(['en', 'hi', 'kn'])
  })
  .refine((data) => data.password === data.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Passwords do not match.'
  });

export function OfficerRegisterPage() {
  const navigate = useNavigate();
  const { registerOfficer } = useAuth();
  const [location, setLocation] = useState({ stateCode: '', districtCode: '', subdistrictCode: '', villageCode: '' });
  const [locError, setLocError] = useState({});
  const [serverError, setServerError] = useState('');

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting }
  } = useForm({
    resolver: zodResolver(officerSchema),
    defaultValues: { preferredLanguage: 'en' }
  });

  const onSubmit = async (values) => {
    setServerError('');
    const nextLocErr = {};
    if (!location.stateCode) nextLocErr.stateCode = 'Select state.';
    if (!location.districtCode) nextLocErr.districtCode = 'Select district.';
    if (!location.subdistrictCode) nextLocErr.subdistrictCode = 'Select taluk / sub-district.';
    if (!location.villageCode) nextLocErr.villageCode = 'Select requested village.';
    if (Object.keys(nextLocErr).length > 0) {
      setLocError(nextLocErr);
      return;
    }

    try {
      await registerOfficer({
        name: values.name,
        phone: values.phone,
        password: values.password,
        confirmPassword: values.confirmPassword,
        requestedVillageCode: location.villageCode,
        preferredLanguage: values.preferredLanguage
      });
      navigate('/officer/status');
    } catch (err) {
      setServerError(getApiErrorMessage(err, 'Application submission failed.'));
    }
  };

  return (
    <PublicLayout>
      <div className="mx-auto max-w-2xl px-4 py-8 sm:px-6">
        <Link to="/roles" className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink-secondary hover:text-navy-900">
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Role Selection
        </Link>

        <Card className="mt-4" padding="p-6 sm:p-8">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-civic bg-navy-50 text-navy-900">
              <BadgeCheck className="h-5 w-5" />
            </div>
            <div>
              <h1 className="font-display text-xl font-bold text-navy-900">Village Officer Application</h1>
              <p className="text-xs text-ink-secondary">Request official administration access for a single village.</p>
            </div>
          </div>

          <div className="mt-5 flex items-start gap-2.5 rounded-civic border border-blue-200 bg-blue-50 p-3.5 text-xs text-blue-900">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-blue-700" />
            <p>
              Officer accounts remain <strong>Pending</strong> until reviewed and approved by the Super Admin. Only <strong>one approved Village Officer</strong> is permitted per village.
            </p>
          </div>

          {serverError && (
            <div className="mt-4 rounded-civic border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-800">
              {serverError}
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-5" noValidate>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Input label="Officer Full Name" placeholder="e.g., Ramesh Gowda" error={errors.name?.message} {...register('name')} />
              <Input
                label="Official Mobile Number"
                type="tel"
                inputMode="numeric"
                maxLength={10}
                placeholder="10-digit mobile number"
                error={errors.phone?.message}
                {...register('phone')}
              />
            </div>

            <LocationCascader
              title="Requested Assigned Village"
              value={location}
              onChange={(next) => {
                setLocation(next);
                setLocError({});
              }}
              errors={locError}
            />

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Input label="Password" type="password" placeholder="At least 8 characters" error={errors.password?.message} {...register('password')} />
              <Input label="Confirm Password" type="password" placeholder="Re-enter password" error={errors.confirmPassword?.message} {...register('confirmPassword')} />
            </div>

            <Select label="Preferred Language" error={errors.preferredLanguage?.message} {...register('preferredLanguage')}>
              {LANGUAGES.map((l) => (
                <option key={l.code} value={l.code}>
                  {l.label} ({l.nativeLabel})
                </option>
              ))}
            </Select>

            <Button type="submit" variant="primary" size="lg" fullWidth disabled={isSubmitting}>
              {isSubmitting ? 'Submitting Application...' : 'Submit Officer Application'}
            </Button>

            <p className="text-center text-xs text-ink-secondary">
              Already applied?{' '}
              <Link to="/login" className="font-semibold text-navy-900 underline">
                Sign in to check application status
              </Link>
            </p>
          </form>
        </Card>
      </div>
    </PublicLayout>
  );
}
