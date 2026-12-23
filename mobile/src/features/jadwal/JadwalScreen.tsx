import { useMemo, useState } from 'react';
import { SectionList, View } from 'react-native';
import { Clock, MapPin } from 'lucide-react-native';
import { useMetaQuery } from '@/application/meta/queries';
import { formatLongDate } from '@/domain/logic';
import type { Event, EventCategory } from '@/domain/types';
import { useEventsQuery } from '@/application/event/queries';
import { Badge, Card, ChipTabs, Text, colors, space, type Tone } from '@/ui';

type Filter = 'Semua' | EventCategory;

const CATEGORY_TONE: Record<EventCategory, Tone> = {
  Ibadah: 'blue',
  'Care Group': 'green',
  Coaching: 'orange',
  Training: 'purple',
  'Acara Khusus': 'teal',
};

interface DateSection {
  title: string;
  data: Event[];
}

function EventCard({ event }: { event: Event }) {
  return (
    <Card accessible accessibilityLabel={`${event.title}, ${event.category}, ${event.time}, ${event.location}${event.note ? `. ${event.note}` : ''}`}
      style={{ flexDirection: 'row', alignItems: 'flex-start', gap: space.md }}>
      <View style={{ flex: 1, gap: 6 }}>
        <Text variant="bodyStrong">{event.title}</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: space.md, rowGap: 4 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
            <Clock size={14} color={colors.textTertiary} />
            <Text variant="callout" color={colors.textSecondary}>{event.time}</Text>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5, flexShrink: 1 }}>
            <MapPin size={14} color={colors.textTertiary} />
            <Text variant="callout" color={colors.textSecondary} style={{ flexShrink: 1 }}>{event.location}</Text>
          </View>
        </View>
        {event.note ? <Text variant="footnote" color={colors.textTertiary}>{event.note}</Text> : null}
      </View>
      <Badge label={event.category} tone={CATEGORY_TONE[event.category] ?? 'ink'} />
    </Card>
  );
}

/** Stack screen: the navigator draws the large "Jadwal" title, so only content is rendered here. */
export default function JadwalScreen() {
  const { data: meta } = useMetaQuery();
  const tabs = useMemo(
    () => (meta?.eventCategories ?? []).map((category) => ({ value: category, label: category })),
    [meta?.eventCategories],
  );
  const eventsQuery = useEventsQuery();
  const events = useMemo(() => eventsQuery.data ?? [], [eventsQuery.data]);
  const [filter, setFilter] = useState<Filter>('Semua');

  const sections = useMemo<DateSection[]>(() => {
    const filtered = filter === 'Semua' ? events : events.filter((e) => e.category === filter);
    const byDate = new Map<string, Event[]>();
    for (const e of filtered) byDate.set(e.date, [...(byDate.get(e.date) ?? []), e]);
    return [...byDate.entries()].map(([date, data]) => ({ title: formatLongDate(date), data }));
  }, [events, filter]);

  return (
    <SectionList
      sections={sections}
      keyExtractor={(e) => e.id}
      stickySectionHeadersEnabled
      contentInsetAdjustmentBehavior="automatic"
      style={{ flex: 1, backgroundColor: colors.bg }}
      contentContainerStyle={{ paddingHorizontal: space.lg, paddingTop: space.sm, paddingBottom: space.xxxl }}
      ListHeaderComponent={
        <View style={{ gap: space.md, paddingBottom: space.sm }}>
          <Text variant="callout" color={colors.textSecondary}>Agenda pelayanan & Care Group GKI Gejayan</Text>
          <ChipTabs items={tabs} value={filter} onChange={setFilter} />
        </View>
      }
      renderSectionHeader={({ section }) => (
        <View style={{ backgroundColor: colors.bg, paddingVertical: space.sm, marginHorizontal: -space.lg, paddingHorizontal: space.lg }}>
          <Text variant="subhead" color={colors.textSecondary} accessibilityRole="header">{section.title}</Text>
        </View>
      )}
      renderItem={({ item }) => <EventCard event={item} />}
      ItemSeparatorComponent={() => <View style={{ height: space.sm }} />}
      SectionSeparatorComponent={() => <View style={{ height: space.xs }} />}
      ListEmptyComponent={
        <Text variant="callout" color={colors.textTertiary} align="center" style={{ paddingVertical: space.xxxl }}>
          {eventsQuery.isLoading
            ? 'Memuat agenda...'
            : eventsQuery.isError
              ? 'Gagal memuat agenda. Coba lagi nanti.'
              : 'Belum ada agenda untuk kategori ini.'}
        </Text>
      }
    />
  );
}
