import { useMemo } from 'react';
import { SelectField } from '@/ui';
import type { DateString } from '@/domain/types';
import { dateOptions } from '@/domain/logic';

/** How many upcoming days the picker offers. */
export const DATE_WINDOW_DAYS = 60;

interface DateSelectFieldProps {
  label?: string;
  value: DateString;
  onChange: (value: DateString) => void;
  error?: string | null;
  includeValue?: DateString;
  days?: number;
}

/** Date picker without a native dependency: a SelectField over the next N days. */
export function DateSelectField({ label = 'Tanggal', value, onChange, error, includeValue, days = DATE_WINDOW_DAYS }: DateSelectFieldProps) {
  const options = useMemo(() => dateOptions('future', days, { includeValue }), [days, includeValue]);
  return <SelectField label={label} value={value} onChange={onChange} options={options} placeholder="Pilih tanggal…" error={error} sheetTitle={label} />;
}
