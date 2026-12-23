import { memo, useMemo } from 'react';
import { View } from 'react-native';
import { ClipboardList } from 'lucide-react-native';
import { useAuthStore } from '@/application/auth/authStore';
import { useCareGroupDetailQuery } from '@/application/care-group/queries';
import { attendanceEditDeadline, formatShortDate, latestIncompleteMeeting } from '@/domain/logic';
import { Card, Text, colors, palette, space } from '@/ui';
import { go } from '../navigation';
import { LinkAction } from '../parts';
import { IconDisc } from './IconDisc';

export const AttendanceReminderCard = memo(function AttendanceReminderCard() {
  const user = useAuthStore((state) => state.user);
  const { data: myCareGroup } = useCareGroupDetailQuery(user?.careGroupId);
  const candidate = useMemo(() => (myCareGroup ? latestIncompleteMeeting(myCareGroup) : undefined), [myCareGroup]);
  if (!myCareGroup || !candidate) return null;
  const filled = Object.keys(candidate.attendance).length;
  return (
    <Card style={{ backgroundColor: palette.blue50, borderWidth: 1, borderColor: palette.blue100 }}>
      <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: space.md }}>
        <IconDisc icon={ClipboardList} tone="blue" />
        <View style={{ flex: 1 }}>
          <Text variant="bodyStrong">Kehadiran Belum Lengkap</Text>
          <Text variant="callout" color={colors.textSecondary} style={{ marginTop: 4 }}>
            Pertemuan “{candidate.topic}” ({formatShortDate(candidate.date)}) baru diisi {filled} dari {myCareGroup.members.length} anggota. Bisa diedit sampai {formatShortDate(attendanceEditDeadline(candidate.date))}.
          </Text>
          <View style={{ marginTop: space.sm }}><LinkAction label="Isi kehadiran" onPress={() => go('/admin?tab=kehadiran')} /></View>
        </View>
      </View>
    </Card>
  );
});
