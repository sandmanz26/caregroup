import type { ReactNode } from 'react';
import { View } from 'react-native';
import { Cake, GraduationCap, MapPin, Phone, type LucideIcon } from 'lucide-react-native';
import { Avatar, Badge, colors, Sheet, space, Text } from '@/ui';
import { formatBirthDate } from '@/domain/logic';
import type { Member } from '@/domain/types';
import { memberRoleTone } from '../lib/labels';

function ContactLine({ icon: Icon, label, value }: { icon: LucideIcon; label: string; value: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, minHeight: 28 }} accessible accessibilityLabel={`${label}: ${value}`}>
      <Icon size={16} color={colors.textTertiary} />
      <Text variant="body" color={colors.textSecondary} style={{ flex: 1 }}>{value}</Text>
    </View>
  );
}

interface MemberDetailSheetProps {
  member: Member | null;
  onClose: () => void;
  /** Action area under the contact details (promote button, move field, notices …). */
  children?: ReactNode;
}

/** Bottom sheet with a member's contact data. Renders nothing visible while `member` is null. */
export function MemberDetailSheet({ member, onClose, children }: MemberDetailSheetProps) {
  return (
    <Sheet visible={!!member} onClose={onClose} title={member?.name ?? ''}>
      {member ? (
        <>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
            <Avatar initials={member.initials} size="md" />
            <Badge label={member.role} tone={memberRoleTone(member.role)} />
          </View>
          <View style={{ gap: space.xs }}>
            <ContactLine icon={Phone} label="No. HP" value={member.phone || '-'} />
            <ContactLine icon={MapPin} label="Alamat" value={member.address || '-'} />
            <ContactLine icon={GraduationCap} label="Universitas" value={member.university || '-'} />
            <ContactLine icon={Cake} label="Tanggal lahir" value={member.birthDate ? formatBirthDate(member.birthDate) : '-'} />
          </View>
          {children}
        </>
      ) : null}
    </Sheet>
  );
}
