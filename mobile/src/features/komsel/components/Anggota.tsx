import { useCallback, useMemo } from 'react';
import { FlatList, View } from 'react-native';
import { Cake } from 'lucide-react-native';
import { upcomingBirthdays } from '@/domain/logic';
import type { CareGroup, Member } from '@/domain/types';
import { Avatar, Badge, Divider, Text, colors, space } from '@/ui';
import { roleTone } from '../sections';
import { Panel } from './Panel';

function MemberRow({ member }: { member: Member }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, paddingVertical: space.sm }}>
      <Avatar initials={member.initials} />
      <Text variant="bodyStrong" style={{ flex: 1 }}>{member.name}</Text>
      <Badge label={member.role} tone={roleTone(member.role)} />
    </View>
  );
}

/**
 * Members of the Care Group plus the birthdays in the next 30 days. A FlatList (it scrolls itself,
 * so the host Sheet must be `scroll={false}`): large groups stay cheap to render.
 */
export function Anggota({ careGroup }: { careGroup: CareGroup }) {
  const upcoming = useMemo(() => upcomingBirthdays(careGroup.members), [careGroup.members]);
  const renderItem = useCallback(({ item }: { item: Member }) => <MemberRow member={item} />, []);

  const header = (
    <View style={{ gap: space.lg, paddingBottom: space.md }}>
      {upcoming.length > 0 ? (
        <Panel title="Ulang Tahun Terdekat" gap={0}>
          {upcoming.map(({ member, daysUntil }, i) => (
            <View key={member.id}>
              {i > 0 ? <Divider /> : null}
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, paddingVertical: space.sm }}>
                <Avatar initials={member.initials} size="sm" />
                <Text variant="callout" style={{ flex: 1 }}>{member.name}</Text>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                  <Cake size={14} color={colors.textTertiary} />
                  <Text variant="footnote" color={colors.textTertiary}>{daysUntil === 0 ? 'Hari ini' : `${daysUntil} hari lagi`}</Text>
                </View>
              </View>
            </View>
          ))}
        </Panel>
      ) : null}
      <Text variant="overline" color={colors.textSecondary} accessibilityRole="header">{`${careGroup.members.length} Anggota`}</Text>
    </View>
  );

  return (
    <FlatList
      data={careGroup.members}
      keyExtractor={(m) => m.id}
      renderItem={renderItem}
      ListHeaderComponent={header}
      ItemSeparatorComponent={Divider}
      contentContainerStyle={{ paddingHorizontal: space.xl, paddingBottom: space.xxl }}
      initialNumToRender={12}
      windowSize={7}
    />
  );
}
