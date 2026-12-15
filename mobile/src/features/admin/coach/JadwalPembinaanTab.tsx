import { useMemo } from 'react';
import { useApp } from '@/store';
import { EventForm } from '../components/EventForm';
import { EventList } from '../components/EventList';
import { Stack } from '../components/FormCard';

export function JadwalPembinaanTab() {
  const { events } = useApp();
  const pembinaan = useMemo(() => events.filter((e) => e.category === 'Coaching').sort((a, b) => a.date.localeCompare(b.date)), [events]);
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
