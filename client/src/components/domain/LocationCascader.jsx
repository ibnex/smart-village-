import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Input, Select } from '../ui/Input';
import { api } from '../../lib/api';

export function LocationCascader({ value, onChange, errors = {}, title }) {
  const { t } = useTranslation();
  const { stateCode = '', districtCode = '', subdistrictCode = '', villageCode = '' } = value || {};
  const [villageSearch, setVillageSearch] = useState('');

  const statesQuery = useQuery({
    queryKey: ['locations', 'states'],
    queryFn: async () => (await api.get('/locations/states')).data.data.states,
    staleTime: 60 * 60 * 1000
  });

  const districtsQuery = useQuery({
    queryKey: ['locations', 'districts', stateCode],
    queryFn: async () => (await api.get('/locations/districts', { params: { stateCode } })).data.data.districts,
    enabled: Boolean(stateCode),
    staleTime: 60 * 60 * 1000
  });

  const subdistrictsQuery = useQuery({
    queryKey: ['locations', 'subdistricts', districtCode],
    queryFn: async () =>
      (await api.get('/locations/subdistricts', { params: { districtCode } })).data.data.subdistricts,
    enabled: Boolean(districtCode),
    staleTime: 60 * 60 * 1000
  });

  const villagesQuery = useQuery({
    queryKey: ['locations', 'villages', subdistrictCode, villageSearch],
    queryFn: async () =>
      (
        await api.get('/locations/villages', {
          params: { subdistrictCode, search: villageSearch || undefined }
        })
      ).data.data.villages,
    enabled: Boolean(subdistrictCode),
    staleTime: 10 * 60 * 1000
  });

  const states = statesQuery.data || [];
  const districts = districtsQuery.data || [];
  const subdistricts = subdistrictsQuery.data || [];
  const villages = villagesQuery.data || [];

  return (
    <fieldset className="space-y-4 rounded-civic border border-border bg-canvas/70 p-4">
      <legend className="px-1 text-xs font-semibold uppercase tracking-wider text-navy-900">
        {title || t('auth.locationTitle')}
      </legend>

      {statesQuery.isError && (
        <p className="rounded bg-red-50 px-3 py-2 text-xs text-red-700">
          Unable to load official LGD states from the server. Ensure the backend API is running.
        </p>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Select
          label={t('auth.state')}
          value={stateCode}
          disabled={statesQuery.isLoading}
          error={errors.stateCode}
          onChange={(e) => {
            setVillageSearch('');
            onChange({
              stateCode: e.target.value,
              districtCode: '',
              subdistrictCode: '',
              villageCode: ''
            });
          }}
        >
          <option value="">{statesQuery.isLoading ? t('common.loading') : t('auth.selectState')}</option>
          {states.map((s) => (
            <option key={s.code} value={s.code}>
              {s.name}
            </option>
          ))}
        </Select>

        <Select
          label={t('auth.district')}
          value={districtCode}
          disabled={!stateCode || districtsQuery.isLoading}
          error={errors.districtCode}
          onChange={(e) => {
            setVillageSearch('');
            onChange({
              stateCode,
              districtCode: e.target.value,
              subdistrictCode: '',
              villageCode: ''
            });
          }}
        >
          <option value="">
            {!stateCode
              ? t('auth.selectState')
              : districtsQuery.isLoading
                ? t('common.loading')
                : t('auth.selectDistrict')}
          </option>
          {districts.map((d) => (
            <option key={d.code} value={d.code}>
              {d.name}
            </option>
          ))}
        </Select>

        <Select
          label={t('auth.subdistrict')}
          value={subdistrictCode}
          disabled={!districtCode || subdistrictsQuery.isLoading}
          error={errors.subdistrictCode}
          onChange={(e) => {
            setVillageSearch('');
            onChange({
              stateCode,
              districtCode,
              subdistrictCode: e.target.value,
              villageCode: ''
            });
          }}
        >
          <option value="">
            {!districtCode
              ? t('auth.selectDistrict')
              : subdistrictsQuery.isLoading
                ? t('common.loading')
                : t('auth.selectSubdistrict')}
          </option>
          {subdistricts.map((sd) => (
            <option key={sd.code} value={sd.code}>
              {sd.name}
            </option>
          ))}
        </Select>

        <div className="space-y-2">
          {subdistrictCode && (
            <Input
              label="Filter Villages (Optional)"
              placeholder="Type village name..."
              value={villageSearch}
              onChange={(e) => setVillageSearch(e.target.value)}
            />
          )}
          <Select
            label={t('auth.village')}
            value={villageCode}
            disabled={!subdistrictCode || villagesQuery.isLoading}
            error={errors.villageCode}
            onChange={(e) =>
              onChange({
                stateCode,
                districtCode,
                subdistrictCode,
                villageCode: e.target.value
              })
            }
          >
            <option value="">
              {!subdistrictCode
                ? t('auth.selectSubdistrict')
                : villagesQuery.isLoading
                  ? t('common.loading')
                  : `${t('auth.selectVillage')} (${villages.length})`}
            </option>
            {villages.map((v) => (
              <option key={v.code} value={v.code}>
                {v.name} (LGD {v.code})
              </option>
            ))}
          </Select>
        </div>
      </div>
    </fieldset>
  );
}
