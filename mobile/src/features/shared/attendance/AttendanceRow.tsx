import { View } from 'react-native';
import { Check, X } from 'lucide-react-native';
import { Avatar, Badge, colors, palette, PressableScale, space, Text } from '@/ui';
import type { Member } from '@/domain/types';

interface AttendanceRowProps {
  member: Member;
  present: boolean;
  /** Tap to toggle Hadir / Tidak hadir. Plain (non-interactive) row when false. */
  editable: boolean;
  /** The edit window has closed (only changes the screen-reader label). */
  locked?: boolean;
  onToggle: () => void;
}

export function AttendanceRow({ member, present, editable, locked, onToggle }: AttendanceRowProps) {
  const status = present ? 'Hadir' : 'Tidak hadir';
  const StatusIcon = present ? Check : X;
  const statusColor = present ? palette.green600 : colors.textTertiary;
  const content = (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: 48 }}>
      <Avatar initials={member.initials} size="sm" />
      <Text variant="body" style={{ flex: 1 }} numberOfLines={2}>{member.name}</Text>
      {member.role === 'Leader' ? <Badge label="Leader" tone="blue" /> : null}
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
        <StatusIcon size={14} color={statusColor} strokeWidth={2.6} />
        <Text variant="subhead" color={statusColor}>{status}</Text>
      </View>
    </View>
  );
  if (!editable) return <View accessible accessibilityLabel={`${member.name}, ${status}${locked ? ', terkunci' : ''}`}>{content}</View>;
  return (
    <PressableScale
      onPress={onToggle}
      haptic
      pressScale={0.99}
      accessibilityRole="checkbox"
      accessibilityLabel={`${member.name}, ${status}`}
      accessibilityHint="Ketuk untuk mengubah kehadiran"
      accessibilityState={{ checked: present }}
    >
      {content}
    </PressableScale>
  );
}
