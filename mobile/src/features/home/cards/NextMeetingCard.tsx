import { memo } from 'react';
import { View } from 'react-native';
import { CalendarDays, MapPin } from 'lucide-react-native';
import { formatShortDate } from '@/domain/logic';
import type { CareGroup, Meeting } from '@/domain/types';
import { Card, Text, colors, space, tones } from '@/ui';
import { go } from '../navigation';
import { CardTitle, LinkAction } from '../parts';

export const NextMeetingCard = memo(function NextMeetingCard({ group, meeting }: { group: CareGroup; meeting: Meeting }) {
  return (
    <Card>
      <CardTitle title="Pertemuan Berikutnya" action={<LinkAction label="Care Group" onPress={() => go('/komsel')} />} />
      <Text variant="bodyStrong">{group.name}</Text>
      <Text variant="callout" color={colors.textSecondary} style={{ marginTop: 2 }}>{meeting.topic}</Text>
      <View style={{ marginTop: space.md, gap: space.sm }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <CalendarDays size={16} color={tones.teal.fg} />
          <Text variant="callout" color={colors.textSecondary} style={{ flex: 1 }}>{formatShortDate(meeting.date)}, {group.meetingTime}</Text>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <MapPin size={16} color={tones.red.fg} />
          <Text variant="callout" color={colors.textSecondary} style={{ flex: 1 }}>{group.meetingLocation}</Text>
        </View>
      </View>
    </Card>
  );
});
