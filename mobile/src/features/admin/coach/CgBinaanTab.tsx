import { View } from 'react-native';
import { Badge, Card, colors, EmptyState, List, space, Text } from '@/ui';
import type { CareGroup } from '@/domain/types';
import { Disclosure } from '../components/Disclosure';
import { Stack } from '../components/FormCard';
import { MemberDetailRow } from '../components/MemberDetailRow';

export function CgBinaanTab({ groups }: { groups: CareGroup[] }) {
  if (groups.length === 0) {
    return <EmptyState title="Belum ada CG yang dibina" body="Hubungi Super Admin untuk ditugaskan membina satu atau lebih Care Group." />;
  }
  return (
    <Stack>
      {groups.map((g) => (
        <Card key={g.id} style={{ gap: space.xs }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
            <View style={{ flex: 1 }}>
              <Text variant="bodyStrong">{g.code} · {g.name}</Text>
              <Text variant="footnote" color={colors.textTertiary}>Leader: {g.leaderName} · {g.members.length} anggota</Text>
            </View>
            <Badge label={g.category} tone="ink" />
          </View>
          <Disclosure
            accessibilityLabel={`Lihat semua anggota dan peran ${g.name}`}
            header={<Text variant="subhead" color={colors.link}>Lihat semua anggota & peran</Text>}
          >
            <List>
              {g.members.map((m) => <MemberDetailRow key={m.id} member={m} size="sm" />)}
            </List>
          </Disclosure>
        </Card>
      ))}
    </Stack>
  );
}
