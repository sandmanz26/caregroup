import { useMemo, useState } from 'react';
import { Button, colors, EmptyState, SelectField, Text, space } from '@/ui';
import { View } from 'react-native';
import { filterMembers, sortMeetingsRecentFirst } from '@/domain/logic';
import type { CareGroup } from '@/domain/types';
import { AttendanceMeetingCard } from './AttendanceMeetingCard';

const PAGE_SIZE = 2;

/** Meetings (newest first, paged) with an optional per-member filter. `canEdit` = the viewer is the leader. */
export function AttendanceSection({ group, canEdit, emptyBody }: { group: CareGroup; canEdit: boolean; emptyBody: string }) {
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [filterMemberId, setFilterMemberId] = useState('');

  const recent = useMemo(() => sortMeetingsRecentFirst(group.meetings), [group.meetings]);
  const members = useMemo(() => filterMembers(group.members, filterMemberId), [group.members, filterMemberId]);
  const filterOptions = useMemo(
    () => [{ value: '', label: 'Semua anggota' }, ...group.members.map((m) => ({ value: m.id, label: m.name }))],
    [group.members],
  );

  return (
    <View style={{ gap: space.lg }}>
      {canEdit ? <Text variant="callout" color={colors.textTertiary}>Sentuh nama anggota untuk menandai kehadiran.</Text> : null}
      <SelectField label="Anggota" value={filterMemberId} onChange={setFilterMemberId} options={filterOptions} sheetTitle="Filter anggota" />
      {recent.length === 0 ? <EmptyState title="Belum ada pertemuan" body={emptyBody} /> : null}
      {recent.slice(0, visibleCount).map((meeting) => (
        <AttendanceMeetingCard key={meeting.id} group={group} meeting={meeting} members={members} canEdit={canEdit} />
      ))}
      {visibleCount < recent.length ? (
        <Button label="Tampilkan lebih banyak" variant="secondary" block onPress={() => setVisibleCount((v) => v + PAGE_SIZE)} />
      ) : null}
    </View>
  );
}
