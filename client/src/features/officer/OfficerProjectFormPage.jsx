import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ArrowLeft } from 'lucide-react';
import { OfficerLayout } from '../../components/layout/OfficerLayout';
import { PageHeader, SkeletonCard } from '../../components/ui/States';
import { Card } from '../../components/ui/Card';
import { Input, Select, Textarea } from '../../components/ui/Input';
import { Button } from '../../components/ui/Button';
import { PROJECT_CATEGORIES, getProjectCategoryLabel } from '../../lib/constants';
import { api, getApiErrorMessage } from '../../lib/api';

const projectSchema = z
  .object({
    projectName: z.string().trim().min(3, 'Enter project name (min 3 characters).').max(150),
    category: z.string().min(1, 'Select a category.'),
    description: z.string().trim().min(10, 'Provide project scope and objectives (min 10 chars).').max(3000),
    budget: z.coerce.number().min(0, 'Budget must be a non-negative amount.'),
    startDate: z.string().min(1, 'Select start date.'),
    expectedEndDate: z.string().min(1, 'Select expected completion date.')
  })
  .refine((d) => !d.startDate || !d.expectedEndDate || d.expectedEndDate >= d.startDate, {
    path: ['expectedEndDate'],
    message: 'Expected end date cannot be earlier than start date.'
  });

const toInputDate = (iso) => (iso ? new Date(iso).toISOString().slice(0, 10) : '');

export function OfficerProjectFormPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [serverError, setServerError] = useState('');

  const existingQuery = useQuery({
    queryKey: ['projects', 'detail', id],
    queryFn: async () => (await api.get(`/projects/${id}`)).data.data.project,
    enabled: isEdit
  });

  const {
    register,
    reset,
    handleSubmit,
    formState: { errors, isSubmitting }
  } = useForm({
    resolver: zodResolver(projectSchema),
    defaultValues: {
      projectName: '',
      category: 'INFRASTRUCTURE',
      description: '',
      budget: '',
      startDate: '',
      expectedEndDate: ''
    }
  });

  useEffect(() => {
    if (existingQuery.data) {
      const p = existingQuery.data;
      reset({
        projectName: p.projectName,
        category: p.category,
        description: p.description,
        budget: p.budget,
        startDate: toInputDate(p.startDate),
        expectedEndDate: toInputDate(p.expectedEndDate)
      });
    }
  }, [existingQuery.data, reset]);

  const onSubmit = async (values) => {
    setServerError('');
    try {
      const res = isEdit
        ? await api.patch(`/projects/${id}`, values)
        : await api.post('/projects', values);
      const savedId = res.data.data.project.id;
      queryClient.invalidateQueries({ queryKey: ['projects'] });
      queryClient.invalidateQueries({ queryKey: ['village', 'overview'] });
      navigate(`/officer/projects/${savedId}`);
    } catch (err) {
      setServerError(getApiErrorMessage(err, 'Unable to save project.'));
    }
  };

  if (isEdit && existingQuery.isLoading) return <OfficerLayout><SkeletonCard lines={6} /></OfficerLayout>;

  return (
    <OfficerLayout>
      <Link to="/officer/projects" className="mb-4 inline-flex items-center gap-1.5 text-xs font-semibold text-ink-secondary hover:text-navy-900">
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to Manage Projects
      </Link>

      <PageHeader
        eyebrow="Village Development Plan"
        title={isEdit ? 'Edit Project Details' : 'Create Development Project'}
        description="Track development progress transparently for citizens of your assigned village."
      />

      <Card className="max-w-2xl" padding="p-6 sm:p-8">
        {serverError && (
          <div className="mb-5 rounded-civic border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-800">
            {serverError}
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
          <Input label="Project Name" placeholder="e.g., Overhead Water Storage Tank Upgrade" error={errors.projectName?.message} {...register('projectName')} />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Select label="Category" error={errors.category?.message} {...register('category')}>
              {PROJECT_CATEGORIES.map((c) => (
                <option key={c.value} value={c.value}>{getProjectCategoryLabel(c.value)}</option>
              ))}
            </Select>
            <Input label="Sanctioned Budget (INR)" type="number" min="0" placeholder="e.g., 1500000" error={errors.budget?.message} {...register('budget')} />
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input label="Start Date" type="date" error={errors.startDate?.message} {...register('startDate')} />
            <Input label="Expected Completion Date" type="date" error={errors.expectedEndDate?.message} {...register('expectedEndDate')} />
          </div>
          <Textarea label="Project Description & Scope" rows={5} placeholder="Describe beneficiaries, ward coverage, and key deliverables..." error={errors.description?.message} {...register('description')} />

          <div className="flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
            <Button variant="secondary" onClick={() => navigate('/officer/projects')}>Cancel</Button>
            <Button type="submit" variant="green" size="lg" disabled={isSubmitting}>
              {isSubmitting ? 'Saving...' : isEdit ? 'Save Project Changes' : 'Create Project'}
            </Button>
          </div>
        </form>
      </Card>
    </OfficerLayout>
  );
}
