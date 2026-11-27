import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Edit3, History, Info } from 'lucide-react';
import { OfficerLayout } from '../../components/layout/OfficerLayout';
import { ErrorState, PageHeader, SkeletonCard } from '../../components/ui/States';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Input, Textarea } from '../../components/ui/Input';
import { Modal } from '../../components/ui/Modal';
import { STAT_FIELDS, formatDate, getStatFieldLabel } from '../../lib/constants';
import { api, getApiErrorMessage } from '../../lib/api';

const fmt = (v) => (typeof v === 'number' ? v.toLocaleString('en-IN') : 'Not recorded');

export function OfficerStatisticsPage() {
  const queryClient = useQueryClient();
  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['village', 'statistics'],
    queryFn: async () => (await api.get('/village/statistics')).data.data
  });

  const [editingField, setEditingField] = useState(null);
  const [correctedValue, setCorrectedValue] = useState('');
  const [reason, setReason] = useState('');
  const [formError, setFormError] = useState('');

  const correctionMutation = useMutation({
    mutationFn: async (payload) => (await api.post('/village/statistics/corrections', payload)).data,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['village'] });
      setEditingField(null);
    },
    onError: (err) => setFormError(getApiErrorMessage(err, 'Failed to save correction.'))
  });

  if (isLoading) return <OfficerLayout><SkeletonCard lines={6} /></OfficerLayout>;
  if (isError) return <OfficerLayout><ErrorState message={getApiErrorMessage(error)} onRetry={refetch} /></OfficerLayout>;

  const { village, statistics } = data;
  const fields = statistics.fields;

  const openModal = (field) => {
    setEditingField(field);
    const val = fields[field.key].currentValue;
    setCorrectedValue(val !== null ? String(val) : '');
    setReason('');
    setFormError('');
  };

  const handleSubmitCorrection = () => {
    const num = Number(correctedValue);
    if (correctedValue === '' || !Number.isInteger(num) || num < 0) {
      setFormError('Enter a valid non-negative whole number.');
      return;
    }
    if (reason.trim().length < 8) {
      setFormError('Provide a clear official reason (at least 8 characters).');
      return;
    }
    setFormError('');
    correctionMutation.mutate({
      fieldName: editingField.key,
      correctedValue: num,
      correctionReason: reason.trim()
    });
  };

  return (
    <OfficerLayout>
      <PageHeader
        eyebrow={`${village.village_name} · Audited Data`}
        title="Village Statistics"
        description="Original Excel baseline records are preserved permanently. Corrections are recorded in MongoDB with full history."
        actions={
          <Link to="/officer/statistics/history">
            <Button variant="secondary" size="sm">
              <History className="h-4 w-4" />
              Correction History
            </Button>
          </Link>
        }
      />

      <div className="mb-5 flex items-start gap-2.5 rounded-civic border border-border bg-surface p-3.5 text-xs text-ink-secondary">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-civicTeal-700" />
        <p>Citizens see the latest corrected values alongside transparency indicators preserving the original baseline record.</p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {STAT_FIELDS.map((field) => {
          const item = fields[field.key];
          return (
            <Card key={field.key} padding="p-5" className="flex flex-col justify-between">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <p className="text-xs font-semibold uppercase tracking-wider text-ink-secondary">
                    {getStatFieldLabel(field.key)}
                  </p>
                  {item.isCorrected && (
                    <span className="rounded-full bg-civicTeal-50 px-2 py-0.5 text-[10px] font-bold text-civicTeal-700">
                      Corrected
                    </span>
                  )}
                </div>

                <p className="tabular-nums mt-2 font-display text-3xl font-extrabold text-navy-900">
                  {fmt(item.currentValue)}
                </p>
                <p className="mt-1.5 text-xs text-ink-secondary">
                  Original baseline: <strong className="tabular-nums text-ink-primary">{fmt(item.originalValue)}</strong>
                </p>
                {item.lastUpdatedAt && (
                  <p className="mt-0.5 text-[11px] text-ink-muted">Last updated {formatDate(item.lastUpdatedAt)}</p>
                )}
              </div>

              <div className="mt-4 border-t border-border pt-3.5">
                <Button variant="secondary" size="sm" fullWidth onClick={() => openModal(field)}>
                  <Edit3 className="h-3.5 w-3.5" />
                  Correct Statistic
                </Button>
              </div>
            </Card>
          );
        })}
      </div>

      <Modal
        open={Boolean(editingField)}
        onClose={() => setEditingField(null)}
        title={editingField ? `Correct ${getStatFieldLabel(editingField.key)}` : ''}
        subtitle="Original baseline Excel data will not be overwritten"
        footer={
          <>
            <Button variant="secondary" onClick={() => setEditingField(null)}>Cancel</Button>
            <Button variant="green" onClick={handleSubmitCorrection} disabled={correctionMutation.isPending}>
              {correctionMutation.isPending ? 'Saving...' : 'Save Correction'}
            </Button>
          </>
        }
      >
        {editingField && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3 rounded-civic border border-border bg-canvas p-3 text-xs">
              <div>
                <p className="text-ink-secondary">Original Baseline</p>
                <p className="tabular-nums mt-0.5 font-display text-base font-bold text-navy-900">
                  {fmt(fields[editingField.key].originalValue)}
                </p>
              </div>
              <div>
                <p className="text-ink-secondary">Current Displayed</p>
                <p className="tabular-nums mt-0.5 font-display text-base font-bold text-civicTeal-700">
                  {fmt(fields[editingField.key].currentValue)}
                </p>
              </div>
            </div>
            <Input label="New Corrected Value" type="number" min="0" step="1" value={correctedValue} onChange={(e) => setCorrectedValue(e.target.value)} />
            <Textarea
              label="Mandatory Correction Reason"
              placeholder="Explain the verified source for this correction..."
              value={reason}
              error={formError}
              onChange={(e) => setReason(e.target.value)}
            />
          </div>
        )}
      </Modal>
    </OfficerLayout>
  );
}
