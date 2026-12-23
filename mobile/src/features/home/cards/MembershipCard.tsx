import { memo } from 'react';
import { View } from 'react-native';
import { Lock, LockOpen } from 'lucide-react-native';
import { useMetaQuery } from '@/application/meta/queries';
import { isMemberStage } from '@/domain/logic';
import type { AttendanceStats, User } from '@/domain/types';
import { Card, ProgressBar, Text, colors, space } from '@/ui';
import { go } from '../navigation';
import { LinkAction } from '../parts';
import { IconDisc } from './IconDisc';

export const MembershipCard = memo(function MembershipCard({ user, stats }: { user: User; stats: AttendanceStats }) {
  const { data: meta } = useMetaQuery();
  if (!meta) return null;
  if (isMemberStage(user.journeyStageId)) {
    return (
      <Card>
        <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: space.md }}>
          <IconDisc icon={LockOpen} tone="green" />
          <View style={{ flex: 1 }}>
            <Text variant="bodyStrong">Pelayanan Terbuka</Text>
            <Text variant="callout" color={colors.textSecondary} style={{ marginTop: 4 }}>
              Kamu sudah menjadi member Care Group ini dan bisa mengambil pelayanan.
            </Text>
            <View style={{ marginTop: space.sm }}><LinkAction label="Lihat pilihan peran" onPress={() => go('/tentang')} /></View>
          </View>
        </View>
      </Card>
    );
  }
  const pct = Math.min(100, Math.round((stats.totalHadir / meta.membershipAttendanceThreshold) * 100));
  return (
    <Card>
      <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: space.md }}>
        <IconDisc icon={Lock} tone="ink" />
        <View style={{ flex: 1 }}>
          <Text variant="bodyStrong">Menuju Member Care Group</Text>
          <Text variant="callout" color={colors.textSecondary} style={{ marginTop: 4 }}>
            Hadir {stats.totalHadir} dari {meta.membershipAttendanceThreshold} pertemuan untuk menjadi member dan bisa mengambil pelayanan.
          </Text>
          <View style={{ marginTop: space.md }}><ProgressBar value={pct} tone="blue" height={8} /></View>
        </View>
      </View>
    </Card>
  );
});
