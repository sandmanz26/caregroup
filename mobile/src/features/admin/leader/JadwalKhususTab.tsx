import { useMemo } from 'react';
import { useApp } from '@/store';
import { EventForm } from '../components/EventForm';
import { EventList } from '../components/EventList';
import { Stack } from '../components/FormCard';

export function JadwalKhususTab() {
  const { events } = useApp();
  const khusus = useMemo(() => events.filter((e) => e.category === 'Acara Khusus'), [events]);
  return (
    <Stack>
      <EventForm
        title="Buat Jadwal Khusus"
        description="Untuk acara yang tidak terkait pertemuan komsel rutin, misalnya makan bersama."
        fixedCategory="Acara Khusus"
        titleLabel="Nama Acara"
        titlePlaceholder="Makan Bersama Komsel"
      />
      <EventList events={khusus} />
    </Stack>
  );
}
