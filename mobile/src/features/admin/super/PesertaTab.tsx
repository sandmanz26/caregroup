import { useCallback, useMemo, useState, type ReactNode } from 'react';
import { SectionList, View } from 'react-native';
import { useCareGroupDetailsQuery } from '@/application/care-group/queries';
import { useMoveMemberMutation } from '@/application/care-group/mutations';
import { Card, colors, Notice, radius, SelectField, space, Text, useScreenContentStyle, type Option } from '@/ui';
import type { CareGroup, Member } from '@/domain/types';
import { AddMemberForm } from '../components/AddMemberForm';
import { MemberDetailRow } from '../components/MemberDetailRow';
import { MemberDetailSheet } from '../components/MemberDetailSheet';
import { TransferRequestsCard } from './TransferRequestsCard';

interface Selection { groupId: string; memberId: string }
interface GroupSection { group: CareGroup; title: string; data: Member[] }

/**
 * Super Admin "Peserta" tab. Members of every Care Group in one SectionList (a section per group),
 * so hundreds of members are virtualized. `header` is the panel's title + chip tabs, rendered as the
 * list header because this tab owns the screen's scrolling.
 */
export function PesertaTab({ header }: { header: ReactNode }) {
  const { data: careGroups = [] } = useCareGroupDetailsQuery();
  const moveMember = useMoveMemberMutation();
  const [selection, setSelection] = useState<Selection | null>(null);
  const [moved, setMoved] = useState<string | null>(null);
  const [error, setError] = useState('');
  const contentStyle = useScreenContentStyle();

  const totalMembers = useMemo(() => careGroups.reduce((sum, g) => sum + g.members.length, 0), [careGroups]);
  const sections = useMemo<GroupSection[]>(
    () => careGroups.map((g) => ({ group: g, title: `${g.name} · ${g.members.length} anggota`, data: g.members })),
    [careGroups],
  );
  const selectedGroup = careGroups.find((g) => g.id === selection?.groupId) ?? null;
  const selected: Member | null = selectedGroup?.members.find((m) => m.id === selection?.memberId) ?? null;
  const targets = useMemo<Option[]>(
    () => careGroups.filter((g) => g.id !== selection?.groupId).map((g) => ({ value: g.id, label: g.name })),
    [careGroups, selection?.groupId],
  );

  async function handleMove(toGroupId: string) {
    if (!selection || !selected || !toGroupId || moveMember.isPending) return;
    setError('');
    const target = careGroups.find((g) => g.id === toGroupId);
    try {
      await moveMember.mutateAsync({
        groupId: selection.groupId,
        memberId: selection.memberId,
        toGroupId,
      });
      setMoved(`${selected.name} dipindahkan ke ${target?.name ?? 'komsel lain'}.`);
      setSelection(null);
    } catch (err) {
      setError(err instanceof Error && err.message.trim() ? err.message : 'Anggota gagal dipindahkan.');
    }
  }

  const renderItem = useCallback(
    ({ item, index, section }: { item: Member; index: number; section: GroupSection }) => {
      const first = index === 0;
      const last = index === section.data.length - 1;
      return (
        <View style={{
          backgroundColor: colors.surface, paddingHorizontal: space.lg,
          borderTopLeftRadius: first ? radius.lg : 0, borderTopRightRadius: first ? radius.lg : 0,
          borderBottomLeftRadius: last ? radius.lg : 0, borderBottomRightRadius: last ? radius.lg : 0,
          borderTopWidth: first ? 0 : 1, borderTopColor: colors.separator,
        }}>
          <MemberDetailRow member={item} onPress={() => { setMoved(null); setError(''); setSelection({ groupId: section.group.id, memberId: item.id }); }} />
        </View>
      );
    },
    [],
  );

  return (
    <>
      <SectionList
        sections={sections}
        keyExtractor={(m) => m.id}
        renderItem={renderItem}
        renderSectionHeader={({ section }) => (
          <Text variant="overline" color={colors.textSecondary} accessibilityRole="header" style={{ paddingHorizontal: space.xs, paddingTop: space.lg, paddingBottom: space.sm }}>
            {section.title}
          </Text>
        )}
        stickySectionHeadersEnabled={false}
        ListHeaderComponent={
          <View style={{ gap: space.lg }}>
            {header}
            <TransferRequestsCard />
            <Card>
              <Text variant="callout" color={colors.textSecondary}>Total peserta di semua Care Group</Text>
              <Text variant="title" accessibilityLabel={`Total peserta ${totalMembers}`}>{totalMembers}</Text>
            </Card>
            <AddMemberForm title="Tambah Peserta ke Care Group" groups={careGroups} />
            <Text variant="footnote" color={colors.textTertiary}>Sentuh nama untuk melihat data kontak & memindahkan komsel.</Text>
            {moved ? <Notice kind="success" text={moved} /> : null}
            {error ? <Notice kind="error" text={error} /> : null}
          </View>
        }
        style={{ flex: 1, backgroundColor: colors.bg }}
        contentContainerStyle={{ ...contentStyle, gap: 0 }}
        contentInsetAdjustmentBehavior="automatic"
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets
        keyboardDismissMode="interactive"
        initialNumToRender={12}
        windowSize={7}
      />
      <MemberDetailSheet member={selected} onClose={() => setSelection(null)}>
        <SelectField
          label="Pindahkan ke"
          value=""
          placeholder="Pindahkan ke komsel lain..."
          options={targets}
          onChange={(id) => void handleMove(id)}
          sheetTitle="Pindahkan ke komsel lain"
        />
        <Text variant="footnote" color={colors.textTertiary}>Anggota langsung dipindahkan setelah komsel tujuan dipilih.</Text>
      </MemberDetailSheet>
    </>
  );
}
