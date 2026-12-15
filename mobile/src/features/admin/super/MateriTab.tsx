import { useState } from 'react';
import { Plus } from 'lucide-react-native';
import { Button, Card, colors, Notice, space, Text, TextField } from '@/ui';
import { useApp } from '@/store';
import { FormCard, Stack } from '../components/FormCard';
import { useFormState } from '../hooks/useFormState';
import { hasErrors, required } from '../lib/validation';

const INITIAL = { week: '', title: '', verse: '', summary: '', questions: '' };

/** Weekly CG materi (route tab id stays 'renungan'). */
export function MateriTab() {
  const { materi, addMateri } = useApp();
  const { values, set, reset } = useFormState(INITIAL);
  const [submitted, setSubmitted] = useState(false);
  const [added, setAdded] = useState(false);

  const errors = { title: required(values.title, 'Judul wajib diisi.'), summary: required(values.summary, 'Ringkasan wajib diisi.') };

  function handleSubmit() {
    setSubmitted(true);
    setAdded(false);
    if (hasErrors(errors)) return;
    addMateri({ week: values.week.trim(), title: values.title.trim(), verse: values.verse.trim(), summary: values.summary.trim(), questions: values.questions.trim() });
    reset();
    setSubmitted(false);
    setAdded(true);
  }

  return (
    <Stack>
      <FormCard title="Tambah Materi CG">
        <TextField label="Minggu" value={values.week} onChangeText={set('week')} placeholder="Minggu ke-2 Agustus" />
        <TextField label="Ayat" value={values.verse} onChangeText={set('verse')} placeholder="Yohanes 3:16" />
        <TextField label="Judul" value={values.title} onChangeText={set('title')} error={submitted ? errors.title : null} />
        <TextField label="Ringkasan" value={values.summary} onChangeText={set('summary')} multiline error={submitted ? errors.summary : null} />
        <TextField label="Pertanyaan diskusi (satu per baris)" value={values.questions} onChangeText={set('questions')} multiline />
        <Button label="Tambah" icon={Plus} block onPress={handleSubmit} />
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
