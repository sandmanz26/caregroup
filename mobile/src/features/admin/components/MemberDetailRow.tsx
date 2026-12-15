import { Avatar, Badge, ListRow } from '@/ui';
import type { Member } from '@/domain/types';
import { memberRoleTone } from '../lib/labels';

/** A tappable member row: avatar, name and role badge. */
export function MemberDetailRow({ member, onPress, size = 'sm' }: { member: Member; onPress?: () => void; size?: 'xs' | 'sm' }) {
  return (
    <ListRow
      title={member.name}
      leading={<Avatar initials={member.initials} size={size} />}
      trailing={<Badge label={member.role} tone={memberRoleTone(member.role)} />}
      onPress={onPress}
      accessibilityHint={onPress ? 'Buka data kontak' : undefined}
    />
  );
}
