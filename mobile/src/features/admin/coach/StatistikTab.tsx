import { View } from 'react-native';
import { Users } from 'lucide-react-native';
import { Badge, Card, colors, List, ListRow, space, Text } from '@/ui';
import type { CareGroup } from '@/domain/types';
import { CoverageCards } from '../components/CoverageCards';
import { Stack } from '../components/FormCard';
import { StatTile } from '../components/StatTile';
import { useStatistik } from '../components/useStatistik';

/** Combined statistics across every Care Group this Coach oversees. */
export function StatistikTab({ groups }: { groups: CareGroup[] }) {
  const summary = useStatistik(groups);
  return (
    <Stack>
      <Card style={{ gap: space.md }}>
        <Text variant="headline" accessibilityRole="header">Ringkasan Semua CG Binaan</Text>
        <View style={{ flexDirection: 'row', gap: space.md }}>
          <StatTile value={groups.length} label="Care Group" />
          <StatTile value={summary.totalMembers} label="Total Anggota" />
        </View>
        <List>
          {summary.perGroupAttendance.map((g) => (
            <ListRow
              key={g.id}
              title={g.name}
              leading={<Users size={16} color={colors.textTertiary} />}
              trailing={<Badge label={g.pct === null ? 'Belum ada data' : `Kehadiran ${g.pct}%`} tone="ink" />}
            />
          ))}
        </List>
      </Card>
      <CoverageCards summary={summary} combined />
    </Stack>
  );
}
