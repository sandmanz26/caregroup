import { useState } from 'react';
import { Plus } from 'lucide-react-native';
import { useCreateMateriMutation, useMateriQuery } from '@/application/materi/queries';
import { Button, Card, colors, Notice, space, Text, TextField } from '@/ui';
import { FormCard, Stack } from '../components/FormCard';
import { useFormState } from '../hooks/useFormState';
import { hasErrors, required } from '../lib/validation';

const INITIAL = { week: '', title: '', verse: '', summary: '', questions: '' };

/** Weekly CG materi (route tab id stays 'renungan'). */
export function MateriTab() {
  const { data: materi = [] } = useMateriQuery();
  const createMateri = useCreateMateriMutation();
  const { values, set, reset } = useFormState(INITIAL);
  const [submitted, setSubmitted] = useState(false);
  const [added, setAdded] = useState(false);
  const [error, setError] = useState('');

  const errors = { title: required(values.title, 'Judul wajib diisi.'), summary: required(values.summary, 'Ringkasan wajib diisi.') };

  async function handleSubmit() {
    setSubmitted(true);
    setAdded(false);
    setError('');
    if (hasErrors(errors)) return;
    try {
      await createMateri.mutateAsync({
        week: values.week.trim(),
        title: values.title.trim(),
        verse: values.verse.trim(),
        summary: values.summary.trim(),
        questions: values.questions
          .split('\n')
          .map((line) => line.trim())
          .filter(Boolean),
      });
      reset();
      setSubmitted(false);
      setAdded(true);
    } catch (err) {
      setError(err instanceof Error && err.message.trim() ? err.message : 'Materi CG gagal ditambahkan.');
    }
  }

  return (
    <Stack>
      <FormCard title="Tambah Materi CG">
        <TextField label="Minggu" value={values.week} onChangeText={set('week')} placeholder="Minggu ke-2 Agustus" />
        <TextField label="Ayat" value={values.verse} onChangeText={set('verse')} placeholder="Yohanes 3:16" />
        <TextField label="Judul" value={values.title} onChangeText={set('title')} error={submitted ? errors.title : null} />
        <TextField label="Ringkasan" value={values.summary} onChangeText={set('summary')} multiline error={submitted ? errors.summary : null} />
        <TextField label="Pertanyaan diskusi (satu per baris)" value={values.questions} onChangeText={set('questions')} multiline />
        {error ? <Notice kind="error" text={error} /> : null}
        <Button label="Tambah" icon={Plus} block loading={createMateri.isPending} onPress={() => void handleSubmit()} />
        {added ? <Notice kind="success" text="Materi CG ditambahkan." /> : null}
      </FormCard>

      <Stack gap={space.md}>
        {materi.map((m) => (
          <Card key={m.id} style={{ gap: 2 }}>
            <Text variant="footnote" color={colors.textTertiary}>{m.week}</Text>
            <Text variant="bodyStrong">{m.title}</Text>
            <Text variant="footnote" color={colors.link}>{m.verse}</Text>
            <Text variant="callout" color={colors.textSecondary} style={{ marginTop: 4 }}>{m.summary}</Text>
          </Card>
        ))}
      </Stack>
    </Stack>
  );
}
