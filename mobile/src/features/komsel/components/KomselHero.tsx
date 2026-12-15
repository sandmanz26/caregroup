import { View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { CalendarDays, MapPin, Users } from 'lucide-react-native';
import { avgAttendanceStatus, capacityStatus } from '@/domain/logic';
import type { CareGroup } from '@/domain/types';
import { Badge, Text, glass, heroGradient, palette, radius, shadow, space } from '@/ui';
import { attendanceTone, capacityTone } from '../sections';

function InfoLine({ icon: Icon, children }: { icon: typeof Users; children: React.ReactNode }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: space.sm }}>
      <Icon size={16} color={palette.blue100} style={{ marginTop: 2 }} />
      <View style={{ flex: 1 }}>{children}</View>
    </View>
  );
}

export function KomselHero({ careGroup }: { careGroup: CareGroup }) {
  const capacity = capacityStatus(careGroup.members.length);
  const avg = avgAttendanceStatus(careGroup);
  const pengurusCount = careGroup.members.filter((m) => m.role === 'Pengurus CG').length;
  return (
    <LinearGradient colors={heroGradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
      style={[{ borderRadius: radius.lg, padding: space.lg, gap: space.md }, shadow.raised]}>
      {careGroup.quote ? <Text variant="scripture" color={palette.white}>“{careGroup.quote}”</Text> : null}
      {careGroup.description ? <Text variant="callout" color={palette.blue100}>{careGroup.description}</Text> : null}
      <InfoLine icon={Users}>
        <Text variant="callout" color={palette.blue100}>
          Leader: <Text variant="callout" weight="PlusJakartaSans_700Bold" color={palette.white}>{careGroup.leaderName}</Text>
          {pengurusCount > 0 ? ` · ${pengurusCount} pengurus` : ''}
        </Text>
      </InfoLine>
      <InfoLine icon={CalendarDays}>
        <Text variant="callout" color={palette.blue100}>{careGroup.meetingDay}, {careGroup.meetingTime} · {careGroup.frequency}</Text>
      </InfoLine>
      <InfoLine icon={MapPin}>
        <Text variant="callout" color={palette.blue100}>{careGroup.meetingLocation}</Text>
      </InfoLine>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm, paddingTop: space.md, borderTopWidth: 1, borderTopColor: glass.divider }}>
        <Badge label={careGroup.code} tone="ink" />
        <Badge label={capacity.label} tone={capacityTone(capacity.color)} />
        {avg ? <Badge label={`Kehadiran rata-rata ${avg.pct}%`} tone={attendanceTone(avg.color)} /> : null}
      </View>
    </LinearGradient>
  );
}
