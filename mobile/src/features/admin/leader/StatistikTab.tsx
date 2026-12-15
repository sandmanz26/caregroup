import { useMemo } from 'react';
import { View } from 'react-native';
import { Card, space, Text } from '@/ui';
import type { CareGroup } from '@/domain/types';
import { CoverageCards } from '../components/CoverageCards';
import { Stack } from '../components/FormCard';
import { StatTile } from '../components/StatTile';
import { useStatistik } from '../components/useStatistik';

export function StatistikTab({ group }: { group: CareGroup }) {
  const groups = useMemo(() => [group], [group]);
  const summary = useStatistik(groups);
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
