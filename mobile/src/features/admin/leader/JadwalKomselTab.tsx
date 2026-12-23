import { useMemo, useState } from 'react';
import { View } from 'react-native';
import { Pencil, Plus } from 'lucide-react-native';
import { useAddMeetingMutation } from '@/application/care-group/mutations';
import { Badge, Button, Card, colors, Notice, space, Text, TextField } from '@/ui';
import { formatLongDate, isPastMeeting } from '@/domain/logic';
import type { CareGroup, Meeting } from '@/domain/types';
import { DateSelectField } from '../components/DateSelectField';
import { FormCard, Stack } from '../components/FormCard';
import { useFormState } from '../hooks/useFormState';
import { hasErrors, required } from '../lib/validation';
import { EditMeetingSheet } from './EditMeetingSheet';

const INITIAL = { date: '', topic: '', description: '' };

export function JadwalKomselTab({ group }: { group: CareGroup }) {
  const addMeeting = useAddMeetingMutation();
  const { values, set, reset } = useFormState(INITIAL);
  const [submitted, setSubmitted] = useState(false);
  const [added, setAdded] = useState(false);
  const [error, setError] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);

  const errors = { date: required(values.date, 'Pilih tanggal.'), topic: required(values.topic, 'Topik wajib diisi.') };
  const meetings = useMemo(() => [...group.meetings].reverse(), [group.meetings]);
  const editing: Meeting | null = group.meetings.find((m) => m.id === editingId) ?? null;

  async function handleSubmit() {
    setSubmitted(true);
    setAdded(false);
    setError('');
    if (hasErrors(errors)) return;
    try {
      await addMeeting.mutateAsync({
        groupId: group.id,
        input: {
          date: values.date,
          topic: values.topic.trim(),
          description: values.description.trim() || null,
        },
      });
      reset();
      setSubmitted(false);
      setAdded(true);
    } catch (err) {
      setError(err instanceof Error && err.message.trim() ? err.message : 'Jadwal gagal ditambahkan.');
    }
  }

  return (
    <Stack>
      <FormCard title="Buat Jadwal Pertemuan Komsel">
        <DateSelectField value={values.date} onChange={set('date')} error={submitted ? errors.date : null} />
        <TextField label="Topik / Renungan" value={values.topic} onChangeText={set('topic')} error={submitted ? errors.topic : null} />
        <TextField label="Deskripsi Acara (opsional)" value={values.description} onChangeText={set('description')} multiline />
        <Text variant="footnote" color={colors.textTertiary}>
          Jam & lokasi otomatis memakai jadwal rutin komsel: {group.meetingTime}, {group.meetingLocation}.
        </Text>
        {error ? <Notice kind="error" text={error} /> : null}
        <Button label="Tambah Jadwal" icon={Plus} block loading={addMeeting.isPending} onPress={() => void handleSubmit()} />
        {added ? <Notice kind="success" text="Jadwal ditambahkan." /> : null}
      </FormCard>

      <Stack gap={space.sm}>
        {meetings.map((m) => {
          const past = isPastMeeting(m.date);
          return (
            <Card key={m.id}>
              <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: space.md }}>
                <View style={{ flex: 1 }}>
                  <Text variant="bodyStrong">{m.topic}</Text>
                  <Text variant="footnote" color={colors.textSecondary}>{formatLongDate(m.date)}</Text>
                  {m.description ? <Text variant="callout" color={colors.textSecondary} style={{ marginTop: 4 }}>{m.description}</Text> : null}
                </View>
                {past ? <Badge label="Sudah berlalu" tone="ink" /> : <Button label="Edit" icon={Pencil} variant="secondary" onPress={() => setEditingId(m.id)} accessibilityHint={`Edit jadwal ${m.topic}`} />}
              </View>
            </Card>
          );
        })}
      </Stack>

      <EditMeetingSheet group={group} meeting={editing} onClose={() => setEditingId(null)} />
    </Stack>
  );
}
