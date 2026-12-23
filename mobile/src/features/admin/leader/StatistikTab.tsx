import { View } from 'react-native';
import { useCareGroupStatisticsQuery } from '@/application/care-group/queries';
import { Card, colors, space, Text } from '@/ui';
import type { CareGroup } from '@/domain/types';
import { CoverageCards } from '../components/CoverageCards';
import { Stack } from '../components/FormCard';
import { StatTile } from '../components/StatTile';

export function StatistikTab({ group }: { group: CareGroup }) {
  const { data: summary, isLoading, isError } = useCareGroupStatisticsQuery();
  if (isLoading) {
    return (
      <Stack>
        <Card><Text variant="callout" color={colors.textSecondary}>Memuat statistik...</Text></Card>
      </Stack>
    );
  }
  if (isError || !summary) {
    return (
      <Stack>
        <Card><Text variant="callout" color={colors.textSecondary}>Gagal memuat statistik. Coba lagi nanti.</Text></Card>
      </Stack>
    );
  }
  return (
    <Stack>
      <Card style={{ gap: space.md }}>
        <Text variant="headline" accessibilityRole="header">Ringkasan</Text>
        <View style={{ flexDirection: 'row', gap: space.md }}>
          <StatTile value={group.members.length} label="Anggota" />
          <StatTile value={summary.avgAttendancePct === null ? '-' : `${summary.avgAttendancePct}%`} label="Rata-rata kehadiran pertemuan" />
        </View>
      </Card>
      <CoverageCards summary={summary} />
    </Stack>
  );
}
