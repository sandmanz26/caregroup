import { View } from 'react-native';
import { Pencil } from 'lucide-react-native';
import { useMetaQuery } from '@/application/meta/queries';
import type { CareGroup } from '@/domain/types';
import { Badge, Divider, Text, colors, space } from '@/ui';
import { Panel } from './Panel';

interface JobdeskRow {
  role: string;
  items?: readonly string[];
  desc?: string;
  editedByLeader?: boolean;
}

export function Jobdesk({ careGroup }: { careGroup: CareGroup | null }) {
  const { data: meta } = useMetaQuery();
  const roleJobdesk = meta?.cgRoleJobdesk ?? [];
  const defaultJobdesk = meta?.defaultPengurusJobdesk ?? [];
  const pengurusItems = careGroup?.pengurusJobdesk ?? defaultJobdesk;
  const anggota = roleJobdesk.find((r) => r.role === 'Anggota');
  const rows: JobdeskRow[] = [
    ...(anggota ? [anggota] : []),
    { role: 'Pengurus CG', items: pengurusItems, editedByLeader: true },
    ...roleJobdesk.filter((r) => r.role !== 'Anggota'),
  ];

  return (
    <Panel gap={0}>
      {rows.map((r, i) => (
        <View key={r.role}>
          {i > 0 ? <Divider /> : null}
          <View style={{ gap: space.xs, paddingVertical: space.md }}>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: space.sm }}>
              <Text variant="bodyStrong">{r.role}</Text>
              {r.editedByLeader ? <Badge label="Diatur Leader" tone="green" icon={Pencil} /> : null}
            </View>
            {r.items ? (
              r.items.map((item) => (
                <View key={item} style={{ flexDirection: 'row', gap: space.sm, paddingLeft: space.xs }}>
                  <Text variant="callout" color={colors.textSecondary}>•</Text>
                  <Text variant="callout" color={colors.textSecondary} style={{ flex: 1 }}>{item}</Text>
                </View>
              ))
            ) : (
              <Text variant="callout" color={colors.textSecondary}>{r.desc}</Text>
            )}
          </View>
        </View>
      ))}
      <Text variant="footnote" color={colors.textTertiary} style={{ marginTop: space.sm }}>
        Jobdesk Pengurus CG disusun dan diedit oleh Leader CG-mu.
      </Text>
    </Panel>
  );
}
