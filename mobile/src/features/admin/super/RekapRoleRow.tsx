import { View } from 'react-native';
import { Badge, colors, List, ListRow, ProgressBar, space, Text } from '@/ui';
import { formatShortDate } from '@/domain/logic';
import type { ServiceRecapRole } from '@/domain/types';
import { Disclosure } from '../components/Disclosure';

/** One bidang: name, distinct-people badge, proportional bar; expands to the per-person rows. */
export function RekapRoleRow({ role, maxCount }: { role: ServiceRecapRole; maxCount: number }) {
  return (
    <Disclosure
      accessibilityLabel={`${role.roleName}, ${role.memberCount} anggota`}
      header={
        <View style={{ gap: space.sm, paddingVertical: space.sm }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.sm }}>
            <Text variant="bodyStrong" style={{ flex: 1 }}>{role.roleName}</Text>
            <Badge label={`${role.memberCount} anggota`} tone="blue" />
          </View>
          <ProgressBar value={(role.memberCount / maxCount) * 100} />
        </View>
      }
    >
      <List>
        {role.members.map((m) => (
          <ListRow
            key={m.memberId ?? m.name}
            title={m.name}
            subtitle={m.careGroupName}
            trailing={<Text variant="footnote" color={colors.textTertiary}>{m.count}× · terakhir {formatShortDate(m.last)}</Text>}
          />
        ))}
      </List>
    </Disclosure>
  );
}
