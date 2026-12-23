import { useEventsQuery } from '@/application/event/queries';
import { EventForm } from '../components/EventForm';
import { EventList } from '../components/EventList';
import { Stack } from '../components/FormCard';

export function JadwalKhususTab() {
  const { data: events = [] } = useEventsQuery({ category: 'Acara Khusus' });
  return (
    <Stack>
      <EventForm
        title="Buat Jadwal Khusus"
        description="Untuk acara yang tidak terkait pertemuan komsel rutin, misalnya makan bersama."
        fixedCategory="Acara Khusus"
        titleLabel="Nama Acara"
        titlePlaceholder="Makan Bersama Komsel"
      />
      <EventList events={events} />
    </Stack>
  );
}
