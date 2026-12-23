import { useMemo, useState } from 'react';
import { Plus } from 'lucide-react-native';
import { useCreateCareGroupMutation } from '@/application/care-group/mutations';
import { useMetaQuery } from '@/application/meta/queries';
import { Button, Notice, SelectField, TextField, type Option } from '@/ui';
import type { CareGroupCategory } from '@/domain/types';
import { FormCard } from '../components/FormCard';
import { TimeField } from '../components/TimeField';
import { useFormState } from '../hooks/useFormState';
import { MEETING_DAYS } from '../lib/labels';
import { hasErrors, required, validateTime } from '../lib/validation';

const INITIAL = { name: '', leaderName: '', meetingDay: '', meetingTime: '', meetingLocation: '', frequency: '' };

export function NewCareGroupForm() {
  const { data: meta } = useMetaQuery();
  const createCareGroup = useCreateCareGroupMutation();
  const { values, set, reset } = useFormState(INITIAL);
  const [category, setCategory] = useState<CareGroupCategory>('Komunitas Persekutuan');
  const [submitted, setSubmitted] = useState(false);
  const [created, setCreated] = useState<string | null>(null);
  const [error, setError] = useState('');

  const categoryOptions = useMemo<Option<CareGroupCategory>[]>(
    () => (meta?.careGroupCategories ?? []).map((c) => ({ value: c, label: c })),
    [meta?.careGroupCategories],
  );
  const dayOptions = useMemo<Option[]>(() => MEETING_DAYS.map((d) => ({ value: d, label: d })), []);
  const errors = {
    name: required(values.name, 'Nama komsel wajib diisi.'),
    leaderName: required(values.leaderName, 'Nama ketua komsel wajib diisi.'),
    meetingTime: validateTime(values.meetingTime),
  };

  async function handleSubmit() {
    setSubmitted(true);
    setCreated(null);
    setError('');
    if (hasErrors(errors)) return;
    try {
      await createCareGroup.mutateAsync({
        name: values.name.trim(),
        category,
        leaderName: values.leaderName.trim(),
        meetingDay: values.meetingDay,
        meetingTime: values.meetingTime.trim(),
        meetingLocation: values.meetingLocation.trim(),
        frequency: values.frequency.trim(),
      });
      setCreated(values.name.trim());
      reset();
      setSubmitted(false);
    } catch (err) {
      setError(err instanceof Error && err.message.trim() ? err.message : 'Komsel gagal dibuat.');
    }
  }

  const err = (key: keyof typeof errors) => (submitted ? errors[key] : null);

  return (
    <FormCard title="Buat Komsel Baru">
      <TextField label="Nama Komsel" value={values.name} onChangeText={set('name')} placeholder='Care Group "..."' error={err('name')} />
      <SelectField label="Kategori" value={category} onChange={setCategory} options={categoryOptions} />
      <TextField label="Nama Ketua Komsel" value={values.leaderName} onChangeText={set('leaderName')} error={err('leaderName')} autoCapitalize="words" />
      <SelectField label="Hari" value={values.meetingDay} onChange={set('meetingDay')} options={dayOptions} placeholder="Pilih hari…" />
      <TimeField value={values.meetingTime} onChangeText={set('meetingTime')} error={err('meetingTime')} />
      <TextField label="Lokasi" value={values.meetingLocation} onChangeText={set('meetingLocation')} />
      <TextField label="Frekuensi" value={values.frequency} onChangeText={set('frequency')} placeholder="2x per bulan" />
      {error ? <Notice kind="error" text={error} /> : null}
      <Button label="Buat Komsel" icon={Plus} block loading={createCareGroup.isPending} onPress={() => void handleSubmit()} />
      {created ? <Notice kind="success" text={`${created} dibuat.`} /> : null}
    </FormCard>
  );
}
