import { View } from 'react-native';
import { Lock } from 'lucide-react-native';
import { Badge, Card, colors, space, Text } from '@/ui';
import { attendanceMeetingView, formatLongDate, formatShortDate } from '@/domain/logic';
import type { CareGroup, Meeting, Member } from '@/domain/types';
import { useUpdateAttendanceMutation } from '@/application/care-group/mutations';
import { AbsentNote } from './AbsentNote';
import { AttendanceRow } from './AttendanceRow';

interface AttendanceMeetingCardProps {
  group: CareGroup;
  meeting: Meeting;
  /** Members to show (all, or the single filtered member). */
  members: Member[];
  /** The viewer is allowed to record attendance (the leader). Editing still stops once the 14-day window closes. */
  canEdit: boolean;
}

/** One meeting with its attendance roll. Shared by the Care Group screen and the leader's Kehadiran tab. */
export function AttendanceMeetingCard({ group, meeting, members, canEdit }: AttendanceMeetingCardProps) {
  const updateAttendance = useUpdateAttendanceMutation();
  const view = attendanceMeetingView(meeting, group.members.length);
  const editable = canEdit && !view.locked;
  return (
    <Card style={{ gap: space.sm, borderWidth: 1, borderColor: colors.separator }}>
      <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: space.md }}>
        <View style={{ flex: 1 }}>
          <Text variant="bodyStrong">{meeting.topic}</Text>
          <Text variant="footnote" color={colors.textTertiary}>{formatLongDate(meeting.date)}</Text>
          {meeting.description ? <Text variant="callout" color={colors.textSecondary} style={{ marginTop: 4 }}>{meeting.description}</Text> : null}
        </View>
        <View style={{ alignItems: 'flex-end', gap: 4 }}>
          <Badge label={`${view.hadirCount}/${view.totalMembers} hadir`} tone="ink" />
          {canEdit && view.locked ? <Badge label="Terkunci" tone="slate" icon={Lock} /> : null}
        </View>
      </View>
      {canEdit && view.locked ? (
        <Text variant="footnote" color={colors.textTertiary}>
          Batas edit kehadiran (14 hari) sudah lewat sejak {formatShortDate(view.editDeadline)}.
        </Text>
      ) : null}
      <View>
        {members.map((m) => {
          const present = !!meeting.attendance[m.id];
          return (
            <View key={m.id}>
              <AttendanceRow
                member={m}
                present={present}
                editable={editable}
                locked={canEdit && view.locked}
                onToggle={() =>
                  updateAttendance.mutate({
                    groupId: group.id,
                    meetingId: meeting.id,
                    memberId: m.id,
                    input: { present: !present },
                  })
                }
              />
              {!present ? (
                <AbsentNote groupId={group.id} meetingId={meeting.id} memberId={m.id} memberName={m.name} note={meeting.attendanceNotes?.[m.id]} editable={editable} />
              ) : null}
            </View>
          );
        })}
      </View>
    </Card>
  );
}
