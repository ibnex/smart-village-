import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Globe2, ImagePlus, Lock, MapPin, Trash2 } from 'lucide-react';
import { CitizenLayout } from '../../components/layout/CitizenLayout';
import { PageHeader } from '../../components/ui/States';
import { Card } from '../../components/ui/Card';
import { Input, Select, Textarea } from '../../components/ui/Input';
import { Button } from '../../components/ui/Button';
import { COMPLAINT_CATEGORIES, getCategoryLabel } from '../../lib/constants';
import { api, getApiErrorMessage } from '../../lib/api';
import { useAuth } from '../../app/AuthContext';

const complaintSchema = z
  .object({
    category: z.string().min(1, 'Please select a complaint category.'),
    otherCategoryText: z.string().trim().optional(),
    description: z.string().trim().min(10, 'Describe the issue clearly (at least 10 characters).').max(2000),
    areaLocality: z.string().trim().min(2, 'Area / Street / Locality is required.').max(200),
    nearbyLandmark: z.string().trim().min(2, 'Nearby Landmark is required.').max(200),
    additionalDirections: z.string().trim().max(500).optional(),
    visibility: z.enum(['public', 'private'])
  })
  .refine(
    (data) => data.category !== 'OTHER' || (data.otherCategoryText && data.otherCategoryText.length >= 3),
    { path: ['otherCategoryText'], message: 'Please specify the complaint category.' }
  );

export function RaiseComplaintPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user } = useAuth();

  const [photoFile, setPhotoFile] = useState(null);
  const [photoPreview, setPhotoPreview] = useState(null);
  const [photoError, setPhotoError] = useState('');
  const [serverError, setServerError] = useState('');

  const {
    register,
    watch,
    setValue,
    handleSubmit,
    formState: { errors, isSubmitting }
  } = useForm({
    resolver: zodResolver(complaintSchema),
    defaultValues: {
      category: '',
      otherCategoryText: '',
      description: '',
      areaLocality: '',
      nearbyLandmark: '',
      additionalDirections: '',
      visibility: 'public'
    }
  });

  const selectedCategory = watch('category');
  const selectedVisibility = watch('visibility');

  const handlePhotoChange = (e) => {
    const file = e.target.files?.[0];
    setPhotoError('');
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setPhotoError('Only JPG, PNG, or WebP images are allowed.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setPhotoError('Photo must be smaller than 5 MB.');
      return;
    }
    setPhotoFile(file);
    const reader = new FileReader();
    reader.onload = () => setPhotoPreview(reader.result);
    reader.readAsDataURL(file);
  };

  const onSubmit = async (values) => {
    setServerError('');
    try {
      let response;
      if (photoFile) {
        const fd = new FormData();
        fd.append('category', values.category);
        if (values.category === 'OTHER') fd.append('otherCategoryText', values.otherCategoryText || '');
        fd.append('description', values.description);
        fd.append('areaLocality', values.areaLocality);
        fd.append('nearbyLandmark', values.nearbyLandmark);
        if (values.additionalDirections) fd.append('additionalDirections', values.additionalDirections);
        fd.append('visibility', values.visibility);
        fd.append('photo', photoFile);
        response = await api.post('/complaints', fd);
      } else {
        response = await api.post('/complaints', values);
      }

      queryClient.invalidateQueries({ queryKey: ['complaints'] });
      queryClient.invalidateQueries({ queryKey: ['village', 'overview'] });
      navigate(`/citizen/complaints/${response.data.data.complaint.id}`);
    } catch (err) {
      setServerError(getApiErrorMessage(err, 'Unable to submit complaint.'));
    }
  };

  return (
    <CitizenLayout>
      <PageHeader
        eyebrow={user?.village?.village_name || 'New Grievance'}
        title={t('complaints.raiseTitle')}
        description={t('complaints.raiseDesc')}
      />

      <Card className="mx-auto max-w-2xl" padding="p-6 sm:p-8">
        {serverError && (
          <div className="mb-5 rounded-civic border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-800">
            {serverError}
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
          <Select label={t('complaints.categoryLabel')} error={errors.category?.message} {...register('category')}>
            <option value="">{t('complaints.selectCategory')}</option>
            {COMPLAINT_CATEGORIES.map((cat) => (
              <option key={cat.value} value={cat.value}>{getCategoryLabel(cat.value)}</option>
            ))}
          </Select>

          {selectedCategory === 'OTHER' && (
            <Input
              label={t('complaints.otherLabel')}
              placeholder="e.g., Community Hall Maintenance"
              error={errors.otherCategoryText?.message}
              {...register('otherCategoryText')}
            />
          )}

          <Textarea
            label={t('complaints.descriptionLabel')}
            rows={5}
            placeholder="Include exact landmark, ward or street name, and duration of the issue."
            error={errors.description?.message}
            {...register('description')}
          />

          <div className="space-y-4 rounded-civic border border-border bg-canvas/70 p-4 sm:p-5">
            <div className="flex items-center gap-2 border-b border-border pb-2.5">
              <MapPin className="h-4 w-4 text-marigold-700" />
              <h2 className="font-display text-sm font-bold text-navy-900">
                {t('complaints.locationSectionTitle')}
              </h2>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Input
                label={t('complaints.areaLocalityLabel')}
                required
                placeholder="e.g. Gandhi Nagar, 2nd Cross"
                error={errors.areaLocality?.message}
                {...register('areaLocality')}
              />
              <Input
                label={t('complaints.nearbyLandmarkLabel')}
                required
                placeholder="e.g. Near Government School"
                error={errors.nearbyLandmark?.message}
                {...register('nearbyLandmark')}
              />
            </div>

            <Textarea
              label={t('complaints.additionalDirectionsLabel')}
              rows={3}
              placeholder="e.g. Behind the school, beside the water tank"
              error={errors.additionalDirections?.message}
              {...register('additionalDirections')}
            />
          </div>

          <div className="space-y-2">
            <p className="text-sm font-medium text-ink-primary">{t('complaints.visibilityLabel')}</p>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => setValue('visibility', 'public')}
                className={`rounded-civic border p-4 text-left transition ${
                  selectedVisibility === 'public'
                    ? 'border-navy-900 bg-navy-50/70 ring-1 ring-navy-900'
                    : 'border-border bg-surface hover:bg-canvas'
                }`}
              >
                <div className="flex items-center gap-2 font-display text-sm font-bold text-navy-900">
                  <Globe2 className="h-4 w-4 text-civicGreen-700" />
                  {t('common.public')}
                </div>
                <p className="mt-1 text-xs leading-relaxed text-ink-secondary">
                  Visible to same-village citizens without revealing your name or phone.
                </p>
              </button>

              <button
                type="button"
                onClick={() => setValue('visibility', 'private')}
                className={`rounded-civic border p-4 text-left transition ${
                  selectedVisibility === 'private'
                    ? 'border-navy-900 bg-navy-50/70 ring-1 ring-navy-900'
                    : 'border-border bg-surface hover:bg-canvas'
                }`}
              >
                <div className="flex items-center gap-2 font-display text-sm font-bold text-navy-900">
                  <Lock className="h-4 w-4 text-navy-700" />
                  {t('common.private')}
                </div>
                <p className="mt-1 text-xs leading-relaxed text-ink-secondary">
                  Visible strictly to you and your assigned Village Officer. Photo stays protected.
                </p>
              </button>
            </div>
          </div>

          <div className="space-y-2">
            <label className="block text-sm font-medium text-ink-primary">
              Optional Photo Evidence <span className="font-normal text-ink-secondary">(JPG, PNG, WebP · max 5 MB)</span>
            </label>
            {!photoPreview ? (
              <label className="flex min-h-[112px] cursor-pointer flex-col items-center justify-center rounded-civic border border-dashed border-border bg-canvas px-4 py-6 text-center transition hover:border-navy-700">
                <ImagePlus className="h-6 w-6 text-navy-700" />
                <span className="mt-2 text-xs font-semibold text-navy-900">Tap to attach a photo</span>
                <input type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={handlePhotoChange} />
              </label>
            ) : (
              <div className="overflow-hidden rounded-civic border border-border bg-canvas p-2">
                <img src={photoPreview} alt="Complaint preview" className="max-h-56 w-full rounded object-cover" />
                <Button size="sm" variant="danger" onClick={() => { setPhotoFile(null); setPhotoPreview(null); }} className="mt-2">
                  <Trash2 className="h-3.5 w-3.5" />
                  Remove Photo
                </Button>
              </div>
            )}
            {photoError && <p className="text-xs font-medium text-red-700">{photoError}</p>}
          </div>

          <div className="flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
            <Button variant="secondary" onClick={() => navigate(-1)}>{t('common.cancel')}</Button>
            <Button type="submit" variant="green" size="lg" disabled={isSubmitting}>
              {isSubmitting ? t('common.loading') : t('complaints.submitButton')}
            </Button>
          </div>
        </form>
      </Card>
    </CitizenLayout>
  );
}
