import { useMemo } from 'react';
import { useMetaQuery } from '@/application/meta/queries';
import type { EventCategory } from '@/domain/types';
import { useEventsQuery } from '@/application/event/queries';
import { EventForm } from '../components/EventForm';
import { EventList } from '../components/EventList';
import { Stack } from '../components/FormCard';

/** Church-wide events; with `fixedCategory` it becomes a single-category schedule (Jadwal Coaching). */
export function EventTab({ title, fixedCategory }: { title: string; fixedCategory?: EventCategory }) {
  const { data: meta } = useMetaQuery();
  const categories = meta?.eventCategories ?? [];
  const { data = [] } = useEventsQuery(fixedCategory ? { category: fixedCategory } : {});
  const list = useMemo(
    () => (fixedCategory ? data.filter((e) => e.category === fixedCategory) : data),
    [data, fixedCategory],
  );
  return (
    <Stack>
      <EventForm title={title} fixedCategory={fixedCategory} categories={categories} notePlaceholder="Tiap Selasa" />
      <EventList events={list} dateFormat="short" showCategory />
    </Stack>
  );
}
