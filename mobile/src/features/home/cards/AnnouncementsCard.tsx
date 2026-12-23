import { memo, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { useAnnouncementsQuery } from '@/application/announcement/queries';
import { formatLongDate, formatShortDate } from '@/domain/logic';
import type { Announcement } from '@/domain/types';
import { Card, List, ListRow, Sheet, Text, colors, space } from '@/ui';
import { CardTitle } from '../parts';
import { PhotoPlaceholder } from './PhotoPlaceholder';

function AnnouncementDetail({ item }: { item: Announcement }) {
  return (
    <View style={{ gap: space.md }}>
      <Text variant="footnote" color={colors.textTertiary}>{formatLongDate(item.date)}</Text>
      {item.images.length > 0 ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} snapToInterval={232} decelerationRate="fast" style={{ marginHorizontal: -space.xl }} contentContainerStyle={{ paddingHorizontal: space.xl, gap: space.sm }}>
          {item.images.map((img, i) => (
            <PhotoPlaceholder key={img.id} caption={img.caption} footer={item.images.length > 1 ? `${i + 1}/${item.images.length}` : undefined} width={224} height={160} />
          ))}
        </ScrollView>
      ) : null}
      <Text variant="body" color={colors.textSecondary}>{item.body}</Text>
    </View>
  );
}

export const AnnouncementsCard = memo(function AnnouncementsCard() {
  const [selected, setSelected] = useState<Announcement | null>(null);
  const { data: announcements = [], isLoading } = useAnnouncementsQuery();
  return (
    <>
      <Card>
        <CardTitle title="Pengumuman" />
        {announcements.length === 0 ? (
          <Text variant="callout" color={colors.textTertiary}>
            {isLoading ? 'Memuat pengumuman...' : 'Belum ada pengumuman.'}
          </Text>
        ) : (
          <List>
            {announcements.map((a) => (
              <ListRow key={a.id} meta={formatShortDate(a.date)} title={a.title} subtitle={a.body} numberOfLines={2} chevron onPress={() => setSelected(a)} accessibilityHint="Buka pengumuman" />
            ))}
          </List>
        )}
      </Card>
      <Sheet visible={!!selected} onClose={() => setSelected(null)} title={selected?.title}>
        {selected ? <AnnouncementDetail item={selected} /> : null}
      </Sheet>
    </>
  );
});
