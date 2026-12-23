import { useMemo, useState } from 'react';
import { Plus } from 'lucide-react-native';
import { useCreateEventMutation } from '@/application/event/queries';
import { Button, Notice, SelectField, TextField, type Option } from '@/ui';
import type { EventCategory } from '@/domain/types';
import { useFormState } from '../hooks/useFormState';
import { hasErrors, required, validateTime } from '../lib/validation';
import { DateSelectField } from './DateSelectField';
import { FormCard } from './FormCard';
import { TimeField } from './TimeField';

interface EventFormProps {
  title: string;
  description?: string;
  /** When set the category is fixed (Acara Khusus, Coaching) and the picker is hidden. */
  fixedCategory?: EventCategory;
  /** Selectable categories when `fixedCategory` is not set. */
  categories?: readonly EventCategory[];
  titlePlaceholder?: string;
  notePlaceholder?: string;
  /** Adds the optional "Untuk Siapa" field, folded into the note as "Untuk: …". */
  audiencePlaceholder?: string;
  titleLabel?: string;
}

const INITIAL = { title: '', date: '', time: '', location: '', audience: '', note: '' };

/** Create-event form shared by Jadwal Khusus (Leader), Event / Jadwal Coaching (Super Admin) and Jadwal Pembinaan (Coach). */
export function EventForm({ title, description, fixedCategory, categories = [], titlePlaceholder, notePlaceholder, audiencePlaceholder, titleLabel = 'Judul' }: EventFormProps) {
  const createEvent = useCreateEventMutation();
  const { values, set, reset } = useFormState(INITIAL);
  const [category, setCategory] = useState<EventCategory | ''>(fixedCategory ?? categories[0] ?? '');
  const [submitted, setSubmitted] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState('');

  const categoryOptions = useMemo<Option<EventCategory>[]>(() => categories.map((c) => ({ value: c, label: c })), [categories]);
  const errors = {
    title: required(values.title, 'Judul wajib diisi.'),
    date: required(values.date, 'Pilih tanggal.'),
    time: validateTime(values.time),
  };

  async function handleSubmit() {
    setSubmitted(true);
    setDone(false);
    setError('');
    if (hasErrors(errors) || !category) return;
    const audienceNote = values.audience.trim() ? `Untuk: ${values.audience.trim()}` : '';
    try {
      await createEvent.mutateAsync({
        date: values.date,
        time: values.time.trim(),
        title: values.title.trim(),
        category,
        location: values.location.trim(),
        note: [audienceNote, values.note.trim()].filter(Boolean).join(' — ') || undefined,
      });
      reset();
      setSubmitted(false);
      setDone(true);
    } catch (err) {
      setError(err instanceof Error && err.message.trim() ? err.message : 'Jadwal gagal ditambahkan.');
    }
  }

  const err = (key: keyof typeof errors) => (submitted ? errors[key] : null);

  return (
    <FormCard title={title} description={description}>
      <TextField label={titleLabel} value={values.title} onChangeText={set('title')} placeholder={titlePlaceholder} error={err('title')} />
      <DateSelectField value={values.date} onChange={set('date')} error={err('date')} />
      <TimeField value={values.time} onChangeText={set('time')} error={err('time')} />
      {!fixedCategory ? <SelectField label="Kategori" value={category} onChange={setCategory} options={categoryOptions} /> : null}
      <TextField label="Lokasi" value={values.location} onChangeText={set('location')} />
      {audiencePlaceholder ? <TextField label="Untuk Siapa (opsional)" value={values.audience} onChangeText={set('audience')} placeholder={audiencePlaceholder} /> : null}
      <TextField label="Catatan (opsional)" value={values.note} onChangeText={set('note')} placeholder={notePlaceholder} />
      {error ? <Notice kind="error" text={error} /> : null}
      <Button label="Tambah" icon={Plus} block loading={createEvent.isPending} onPress={() => void handleSubmit()} />
      {done ? <Notice kind="success" text="Jadwal ditambahkan." /> : null}
    </FormCard>
  );
}
