import { useMemo, useState } from 'react';
import { Plus } from 'lucide-react-native';
import { Button, Notice, SelectField, TextField, type Option } from '@/ui';
import { careGroupCategories } from '@/domain/data/seed';
import type { CareGroupCategory } from '@/domain/types';
import { useApp } from '@/store';
import { FormCard } from '../components/FormCard';
import { TimeField } from '../components/TimeField';
import { useFormState } from '../hooks/useFormState';
import { MEETING_DAYS } from '../lib/labels';
import { hasErrors, required, validateTime } from '../lib/validation';

const INITIAL = { name: '', leaderName: '', meetingDay: '', meetingTime: '', meetingLocation: '', frequency: '' };

export function NewCareGroupForm() {
  const { addCareGroup } = useApp();
  const { values, set, reset } = useFormState(INITIAL);
  const [category, setCategory] = useState<CareGroupCategory>(careGroupCategories[0] ?? 'Komunitas Persekutuan');
  const [submitted, setSubmitted] = useState(false);
  const [created, setCreated] = useState<string | null>(null);

  const categoryOptions = useMemo<Option<CareGroupCategory>[]>(() => careGroupCategories.map((c) => ({ value: c, label: c })), []);
  const dayOptions = useMemo<Option[]>(() => MEETING_DAYS.map((d) => ({ value: d, label: d })), []);
  const errors = {
    name: required(values.name, 'Nama komsel wajib diisi.'),
    leaderName: required(values.leaderName, 'Nama ketua komsel wajib diisi.'),
    meetingTime: validateTime(values.meetingTime),
  };

  function handleSubmit() {
    setSubmitted(true);
    setCreated(null);
    if (hasErrors(errors)) return;
    addCareGroup({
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
      <Button label="Buat Komsel" icon={Plus} block onPress={handleSubmit} />
      {created ? <Notice kind="success" text={`${created} dibuat.`} /> : null}
    </FormCard>
  );
}
