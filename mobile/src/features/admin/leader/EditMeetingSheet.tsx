import { useState } from 'react';
import { View } from 'react-native';
import { Save } from 'lucide-react-native';
import { useUpdateMeetingMutation } from '@/application/care-group/mutations';
import { Button, Notice, Sheet, space, TextField } from '@/ui';
import type { CareGroup, Meeting } from '@/domain/types';
import { DateSelectField } from '../components/DateSelectField';
import { hasErrors, required } from '../lib/validation';

function EditMeetingForm({ group, meeting, onDone }: { group: CareGroup; meeting: Meeting; onDone: () => void }) {
  const updateMeeting = useUpdateMeetingMutation();
  const [date, setDate] = useState(meeting.date);
  const [topic, setTopic] = useState(meeting.topic);
  const [description, setDescription] = useState(meeting.description ?? '');
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState('');

  const errors = { date: required(date, 'Pilih tanggal.'), topic: required(topic, 'Topik wajib diisi.') };

  async function handleSave() {
    setSubmitted(true);
    setError('');
    if (hasErrors(errors)) return;
    try {
      await updateMeeting.mutateAsync({
        groupId: group.id,
        meetingId: meeting.id,
        input: { date, topic: topic.trim(), description: description.trim() || null },
      });
      onDone();
    } catch (err) {
      setError(err instanceof Error && err.message.trim() ? err.message : 'Jadwal gagal disimpan.');
    }
  }

  return (
    <>
      <DateSelectField value={date} onChange={setDate} includeValue={meeting.date} error={submitted ? errors.date : null} />
      <TextField label="Topik / Renungan" value={topic} onChangeText={setTopic} error={submitted ? errors.topic : null} />
      <TextField label="Deskripsi Acara (opsional)" value={description} onChangeText={setDescription} multiline />
      {error ? <Notice kind="error" text={error} /> : null}
      <View style={{ flexDirection: 'row', gap: space.md }}>
        <View style={{ flex: 1 }}><Button label="Batal" variant="secondary" block onPress={onDone} /></View>
        <View style={{ flex: 1 }}><Button label="Simpan" icon={Save} block loading={updateMeeting.isPending} onPress={() => void handleSave()} /></View>
      </View>
    </>
  );
}

/** Edit sheet for a meeting that has not happened yet. */
export function EditMeetingSheet({ group, meeting, onClose }: { group: CareGroup; meeting: Meeting | null; onClose: () => void }) {
  return (
    <Sheet visible={!!meeting} onClose={onClose} title="Edit Jadwal Komsel">
      {meeting ? <EditMeetingForm key={meeting.id} group={group} meeting={meeting} onDone={onClose} /> : null}
    </Sheet>
  );
}
