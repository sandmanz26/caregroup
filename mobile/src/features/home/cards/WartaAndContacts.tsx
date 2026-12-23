import { memo } from 'react';
import { Pressable, View } from 'react-native';
import { Newspaper, Phone } from 'lucide-react-native';
import { useAuthStore } from '@/application/auth/authStore';
import { useCareGroupDetailQuery } from '@/application/care-group/queries';
import { useMetaQuery } from '@/application/meta/queries';
import { callPhone } from '@/platform/actions';
import { Badge, Card, List, Text, colors, palette, space } from '@/ui';
import { CardTitle } from '../parts';
import { IconDisc } from './IconDisc';

function ContactRow({ name, role, phone }: { name: string; role: string; phone: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: 56, paddingVertical: space.sm }}>
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text variant="bodyStrong" numberOfLines={2}>{name}</Text>
        <Text variant="footnote" color={colors.textTertiary}>{role}</Text>
        <Text variant="subhead" color={colors.link} style={{ marginTop: 2 }}>{phone}</Text>
      </View>
      <Pressable onPress={() => void callPhone(phone)} accessibilityRole="button" accessibilityLabel={`Telepon ${name}`}
        style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: palette.green100, alignItems: 'center', justifyContent: 'center' }}>
        <Phone size={19} color={palette.green600} />
      </Pressable>
    </View>
  );
}

/** Warta Jemaat → Contact Us. (Q&A and Kegiatan are rendered by the screen to keep scroll-to-Q&A simple.) */
export const WartaAndContacts = memo(function WartaAndContacts() {
  const user = useAuthStore((state) => state.user);
  const { data: myCareGroup } = useCareGroupDetailQuery(user?.careGroupId);
  const { data: meta } = useMetaQuery();
  const leader = myCareGroup?.members.find((m) => m.role === 'Leader');
  const churchContacts = meta?.churchContacts ?? [];
  return (
    <>
      <Card style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.md }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
          <IconDisc icon={Newspaper} tone="blue" />
          <Text variant="bodyStrong">Warta Jemaat</Text>
        </View>
        <Badge label="Segera hadir" />
      </Card>
      <Card>
        <CardTitle title="Contact Us" />
        <List>
          {leader?.phone ? <ContactRow name={leader.name} role="Leader Care Group Kamu" phone={leader.phone} /> : null}
          {churchContacts.map((c) => <ContactRow key={c.name} name={c.name} role={c.role} phone={c.phone} />)}
        </List>
      </Card>
    </>
  );
});
