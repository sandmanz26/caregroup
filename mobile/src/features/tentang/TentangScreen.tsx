import { View } from 'react-native';
import { Lock } from 'lucide-react-native';
import { sdaRoles } from '@/domain/data/seed';
import { canApplyForPelayanan } from '@/domain/logic';
import { FormScroll } from '@/features/profil/FormScroll';
import { useApp } from '@/store';
import { Badge, Card, IconTile, List, Section, Text, colors, space } from '@/ui';
import { ApplySection } from './ApplySection';
import { sdaTone } from './eligibility';

function LockedCard() {
  return (
    <Card style={{ flexDirection: 'row', gap: space.md, alignItems: 'flex-start' }}>
      <IconTile icon={Lock} tone="slate" size={40} round solid={false} />
      <View style={{ flex: 1, gap: space.xs }}>
        <Text variant="headline" accessibilityRole="header">Pelayanan Belum Terbuka</Text>
        <Text variant="callout" color={colors.textSecondary}>
          Selesaikan proses menjadi member Care Group dulu untuk bisa mengajukan pelayanan. Cek progresmu di halaman Home.
        </Text>
      </View>
    </Card>
  );
}

export default function TentangScreen() {
  const { user } = useApp();
  if (!user) return null;

  return (
    <FormScroll>
      <Text variant="callout" color={colors.textSecondary} style={{ paddingHorizontal: space.xxs }}>
        Sistem pemberdayaan, penggembalaan & peningkatan peran aktifis GKI Gejayan — “1 orang, 1 Care Group, 1 pelayanan.”
      </Text>

      <Section title="Peran Pelayanan">
        <Card>
          <List>
            {sdaRoles.map((r) => (
              <View key={r.id} style={{ gap: space.xs, paddingVertical: space.md }}>
                <Badge label={r.name} tone={sdaTone[r.color]} />
                <Text variant="callout" color={colors.textSecondary}>{r.desc}</Text>
              </View>
            ))}
          </List>
        </Card>
      </Section>

      {user.role === 'jemaat' ? (canApplyForPelayanan(user) ? <ApplySection user={user} /> : <LockedCard />) : null}
    </FormScroll>
  );
}
