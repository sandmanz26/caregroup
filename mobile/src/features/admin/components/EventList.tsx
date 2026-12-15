import { View } from 'react-native';
import { Badge, Card, colors, EmptyState, space, Text } from '@/ui';
import { formatLongDate, formatShortDate } from '@/domain/logic';
import type { Event } from '@/domain/types';
import { Stack } from './FormCard';

interface EventListProps {
  events: Event[];
  /** 'long' = "Kamis, 13 Agustus 2026", 'short' = "13 Agu". */
  dateFormat?: 'long' | 'short';
  showCategory?: boolean;
  showNote?: boolean;
  emptyTitle?: string;
}

function subtitle(e: Event, dateFormat: 'long' | 'short'): string {
  const date = dateFormat === 'long' ? formatLongDate(e.date) : formatShortDate(e.date);
  return [e.time ? `${date}, ${e.time}` : date, e.location].filter(Boolean).join(' · ');
}

export function EventList({ events, dateFormat = 'long', showCategory, showNote, emptyTitle = 'Belum ada jadwal' }: EventListProps) {
  if (events.length === 0) return <EmptyState title={emptyTitle} />;
  return (
    <Stack gap={space.sm}>
      {events.map((e) => (
        <Card key={e.id} style={{ gap: space.xs }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
            <View style={{ flex: 1 }}>
              <Text variant="bodyStrong">{e.title}</Text>
              <Text variant="footnote" color={colors.textSecondary}>{subtitle(e, dateFormat)}</Text>
            </View>
            {showCategory ? <Badge label={e.category} tone="ink" /> : null}
          </View>
          {showNote && e.note ? <Text variant="callout" color={colors.textSecondary}>{e.note}</Text> : null}
        </Card>
      ))}
    </Stack>
  );
}
