import { useMemo } from 'react';
import { View } from 'react-native';
import { Badge, Card, colors, SelectField, space, Text, type Option } from '@/ui';
import type { Account, CareGroup } from '@/domain/types';
import { useApp } from '@/store';

const NONE = 'Belum ditentukan';

export function CareGroupCard({ group, coaches }: { group: CareGroup; coaches: Account[] }) {
  const { setCareGroupLeader, setCareGroupCoach } = useApp();
  const leaderOptions = useMemo<Option[]>(() => group.members.map((m) => ({ value: m.id, label: m.name })), [group.members]);
  const coachOptions = useMemo<Option[]>(() => [{ value: '', label: NONE }, ...coaches.map((c) => ({ value: c.id, label: c.name }))], [coaches]);
  const schedule = [group.meetingDay, group.meetingTime].filter(Boolean).join(', ');
  return (
    <Card style={{ gap: space.md }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
        <View style={{ flex: 1 }}>
          <Text variant="bodyStrong">{group.name}</Text>
          <Text variant="footnote" color={colors.textTertiary}>{group.category} · {group.members.length} anggota</Text>
        </View>
        {schedule ? <Badge label={schedule} tone="ink" /> : null}
      </View>
      <SelectField label="Ketua Komsel" value={group.leaderId ?? ''} onChange={(id) => setCareGroupLeader(group.id, id)} options={leaderOptions} placeholder={NONE} sheetTitle={`Ketua Komsel — ${group.name}`} />
      <SelectField label="Coach" value={group.coachId ?? ''} onChange={(id) => setCareGroupCoach(group.id, id || null)} options={coachOptions} sheetTitle={`Coach — ${group.name}`} />
    </Card>
  );
}
