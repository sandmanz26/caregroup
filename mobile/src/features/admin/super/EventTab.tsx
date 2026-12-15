import { useMemo } from 'react';
import { eventCategories } from '@/domain/data/seed';
import type { EventCategory } from '@/domain/types';
import { useApp } from '@/store';
import { EventForm } from '../components/EventForm';
import { EventList } from '../components/EventList';
import { Stack } from '../components/FormCard';

const CATEGORIES = eventCategories.filter((c): c is EventCategory => c !== 'Semua');

/** Church-wide events; with `fixedCategory` it becomes a single-category schedule (Jadwal Coaching). */
export function EventTab({ title, fixedCategory }: { title: string; fixedCategory?: EventCategory }) {
  const { events } = useApp();
  const list = useMemo(() => (fixedCategory ? events.filter((e) => e.category === fixedCategory) : events), [events, fixedCategory]);
  return (
    <Stack>
      <EventForm title={title} fixedCategory={fixedCategory} categories={CATEGORIES} notePlaceholder="Tiap Selasa" />
      <EventList events={list} dateFormat="short" showCategory />
    </Stack>
  );
}
