import { useState } from 'react';
import { View } from 'react-native';
import { Save } from 'lucide-react-native';
import { Button, Sheet, space, TextField } from '@/ui';
import type { CareGroup, Meeting } from '@/domain/types';
import { useApp } from '@/store';
import { DateSelectField } from '../components/DateSelectField';
import { hasErrors, required } from '../lib/validation';

function EditMeetingForm({ group, meeting, onDone }: { group: CareGroup; meeting: Meeting; onDone: () => void }) {
  const { updateMeeting } = useApp();
  const [date, setDate] = useState(meeting.date);
  const [topic, setTopic] = useState(meeting.topic);
  const [description, setDescription] = useState(meeting.description ?? '');
  const [submitted, setSubmitted] = useState(false);

  const errors = { date: required(date, 'Pilih tanggal.'), topic: required(topic, 'Topik wajib diisi.') };

  function handleSave() {
    setSubmitted(true);
    if (hasErrors(errors)) return;
    updateMeeting(group.id, meeting.id, { date, topic: topic.trim(), description: description.trim() });
    onDone();
  }

  return (
    <>
      <DateSelectField value={date} onChange={setDate} includeValue={meeting.date} error={submitted ? errors.date : null} />
      <TextField label="Topik / Renungan" value={topic} onChangeText={setTopic} error={submitted ? errors.topic : null} />
      <TextField label="Deskripsi Acara (opsional)" value={description} onChangeText={setDescription} multiline />
      <View style={{ flexDirection: 'row', gap: space.md }}>
        <View style={{ flex: 1 }}><Button label="Batal" variant="secondary" block onPress={onDone} /></View>
        <View style={{ flex: 1 }}><Button label="Simpan" icon={Save} block onPress={handleSave} /></View>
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
