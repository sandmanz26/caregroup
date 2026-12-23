import { View } from 'react-native';
import { useCareGroupDirectoryQuery } from '@/application/care-group/queries';
import { useMetaQuery } from '@/application/meta/queries';
import { Badge, Divider, Text, colors, space } from '@/ui';
import { capacityTone } from '../sections';
import { Panel } from './Panel';

export function InfoUmum() {
  const metaQuery = useMetaQuery();
  const directoryQuery = useCareGroupDirectoryQuery();
  const meta = metaQuery.data;
  const careGroups = directoryQuery.data ?? [];

  if (!meta) {
    return (
      <Panel title="Info Care Group">
        <Text variant="callout" color={colors.textTertiary}>
          {metaQuery.isLoading ? 'Memuat info Care Group...' : 'Info Care Group belum tersedia.'}
        </Text>
      </Panel>
    );
  }

  return (
    <View style={{ gap: space.lg }}>
      <Panel title="Apa itu Care Group?">
        <Text variant="callout" color={colors.textSecondary}>{meta.cgGeneralInfo.definition}</Text>
      </Panel>

      <Panel title="Aturan & Penamaan">
        <Text variant="callout" color={colors.textSecondary}>{meta.cgGeneralInfo.capacityRule}</Text>
        <Text variant="callout" color={colors.textSecondary}>{meta.cgGeneralInfo.namingRule}</Text>
        <Text variant="callout" color={colors.textSecondary}>{meta.cgGeneralInfo.trainingScheduleNote}</Text>
      </Panel>

      <Panel title="Cara Bergabung" gap={space.sm}>
        {meta.cgGeneralInfo.registrationSteps.map((step, i) => (
          <View key={step} style={{ flexDirection: 'row', gap: space.sm }}>
            <Text variant="callout" color={colors.textTertiary}>{i + 1}.</Text>
            <Text variant="callout" color={colors.textSecondary} style={{ flex: 1 }}>{step}</Text>
          </View>
        ))}
      </Panel>

      <Panel title="Daftar Care Group" gap={0}>
        {careGroups.length === 0 ? (
          <Text variant="callout" color={colors.textTertiary}>
            {directoryQuery.isLoading ? 'Memuat daftar Care Group...' : 'Belum ada Care Group.'}
          </Text>
        ) : (
          careGroups.map((g, i) => (
            <View key={g.id}>
              {i > 0 ? <Divider /> : null}
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.sm, paddingVertical: space.md }}>
                <View style={{ flex: 1 }}>
                  <Text variant="bodyStrong">{g.code} · {g.name}</Text>
                  <Text variant="footnote" color={colors.textTertiary}>Leader: {g.leaderName} · {g.memberCount} anggota</Text>
                </View>
                <Badge label={g.capacity.label} tone={capacityTone(g.capacity.color)} />
              </View>
            </View>
          ))
        )}
      </Panel>
    </View>
  );
}
