import { View } from 'react-native';
import { cgGeneralInfo } from '@/domain/data/seed';
import { capacityStatus } from '@/domain/logic';
import type { CareGroup } from '@/domain/types';
import { Badge, Divider, Text, colors, space } from '@/ui';
import { capacityTone } from '../sections';
import { Panel } from './Panel';

export function InfoUmum({ careGroups }: { careGroups: CareGroup[] }) {
  return (
    <View style={{ gap: space.lg }}>
      <Panel title="Apa itu Care Group?">
        <Text variant="callout" color={colors.textSecondary}>{cgGeneralInfo.definition}</Text>
      </Panel>

      <Panel title="Aturan & Penamaan">
        <Text variant="callout" color={colors.textSecondary}>{cgGeneralInfo.capacityRule}</Text>
        <Text variant="callout" color={colors.textSecondary}>{cgGeneralInfo.namingRule}</Text>
        <Text variant="callout" color={colors.textSecondary}>{cgGeneralInfo.trainingScheduleNote}</Text>
      </Panel>

      <Panel title="Cara Bergabung" gap={space.sm}>
        {cgGeneralInfo.registrationSteps.map((step, i) => (
          <View key={step} style={{ flexDirection: 'row', gap: space.sm }}>
            <Text variant="callout" color={colors.textTertiary}>{i + 1}.</Text>
            <Text variant="callout" color={colors.textSecondary} style={{ flex: 1 }}>{step}</Text>
          </View>
        ))}
      </Panel>

      <Panel title="Daftar Care Group" gap={0}>
        {careGroups.map((g, i) => {
          const cap = capacityStatus(g.members.length);
          return (
            <View key={g.id}>
              {i > 0 ? <Divider /> : null}
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.sm, paddingVertical: space.md }}>
                <View style={{ flex: 1 }}>
                  <Text variant="bodyStrong">{g.code} · {g.name}</Text>
                  <Text variant="footnote" color={colors.textTertiary}>Leader: {g.leaderName} · {g.members.length} anggota</Text>
                </View>
                <Badge label={cap.label} tone={capacityTone(cap.color)} />
              </View>
            </View>
          );
        })}
      </Panel>
    </View>
  );
}
