import { useMemo } from 'react';
import { useEventsQuery } from '@/application/event/queries';
import { EventForm } from '../components/EventForm';
import { EventList } from '../components/EventList';
import { Stack } from '../components/FormCard';

export function JadwalPembinaanTab() {
  const { data = [] } = useEventsQuery({ category: 'Coaching' });
  const pembinaan = useMemo(() => [...data].sort((a, b) => a.date.localeCompare(b.date)), [data]);
  return (
    <Stack>
      <EventForm
        title="Buat Jadwal Pembinaan"
        description="Untuk pertemuan pembinaan dengan Leader, Kandidat Leader, Calon Leader, atau Pengurus CG yang kamu bina."
        fixedCategory="Coaching"
        titlePlaceholder="Pembinaan Leader Triwulan"
        audiencePlaceholder="Leader & Kandidat Leader CG Kasih Setia"
      />
      <EventList events={pembinaan} showNote />
    </Stack>
  );
}
