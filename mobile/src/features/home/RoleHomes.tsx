import { useMemo } from 'react';
import { View } from 'react-native';
import { BookOpenText, CalendarDays, ChevronRight, CircleUser, HeartHandshake, Info, Settings, ShieldCheck, Users } from 'lucide-react-native';
import { useAuthStore } from '@/application/auth/authStore';
import { useCareGroupsQuery } from '@/application/care-group/queries';
import { useEventsQuery } from '@/application/event/queries';
import { usePelayananRecapQuery } from '@/application/pelayanan/queries';
import { useTransfersQuery } from '@/application/transfer/queries';
import { usePendingRegistrationsQuery } from '@/application/user/queries';
import type { AppHref } from '@/domain/types';
import { TODAY } from '@/domain/logic';
import { Badge, Card, List, PressableScale, Text, colors, space, IconTile } from '@/ui';
import { AnnouncementsCard, ServiceJourneyCard, TemuFirmanCard } from './cards';
import { go } from './navigation';
import { CardTitle, LinkAction } from './parts';
import { ShortcutGrid, type ShortcutItem } from './ShortcutGrid';
import { HomeFrame } from './HomeFrame';
import { FaithfulJourneyCarousel } from '../shared/FaithfulJourney';

const nav = (label: string, icon: ShortcutItem['icon'], tone: ShortcutItem['tone'], href: AppHref): ShortcutItem => ({ label, icon, tone, onPress: () => go(href) });

function Shortcuts({ items, cols }: { items: ShortcutItem[]; cols?: 3 | 4 }) {
  return <Card><ShortcutGrid items={items} cols={cols} /></Card>;
}

function StatTile({ value, label }: { value: number; label: string }) {
  return (
    <Card style={{ flex: 1, alignItems: 'center', paddingHorizontal: space.sm }} accessible accessibilityLabel={`${value} ${label}`}>
      <Text variant="title">{value}</Text>
      <Text variant="footnote" color={colors.textTertiary}>{label}</Text>
    </Card>
  );
}

export function SuperAdminHome() {
  const { data: careGroups = [] } = useCareGroupsQuery();
  const { data: events = [] } = useEventsQuery();
  const { data: recap = [] } = usePelayananRecapQuery();
  const { data: transferRequests = [] } = useTransfersQuery();
  const { data: pendingRegistrations = [] } = usePendingRegistrationsQuery();
  const totalMembers = useMemo(() => careGroups.reduce((sum, g) => sum + g.memberCount, 0), [careGroups]);
  const upcoming = useMemo(() => events.filter((e) => e.date >= TODAY).length, [events]);
  const waiting = useMemo(() => transferRequests.filter((r) => r.status === 'menunggu').length, [transferRequests]);

  const items = useMemo<ShortcutItem[]>(() => [
    nav('Panel Admin', ShieldCheck, 'purple', '/admin'),
    nav('Care Group', Users, 'blue', '/komsel'),
    nav('Temu Firman', BookOpenText, 'green', '/temu-firman'),
    nav('Jadwal', CalendarDays, 'teal', '/jadwal'),
    nav('Doa', HeartHandshake, 'magenta', '/doa'),
    nav('Profil', CircleUser, 'navy', '/profil'),
    nav('Pengaturan', Settings, 'slate', '/pengaturan'),
  ], []);

  return (
    <HomeFrame>
      <TemuFirmanCard />
      <Shortcuts items={items} />
      <View style={{ flexDirection: 'row', gap: space.md }}>
        <StatTile value={careGroups.length} label="Care Group" />
        <StatTile value={totalMembers} label="Peserta" />
        <StatTile value={upcoming} label="Agenda" />
      </View>
      {waiting > 0 || pendingRegistrations.length > 0 ? (
        <PressableScale onPress={() => go('/admin')} accessibilityLabel={`Perlu tindakan. ${pendingRegistrations.length} pendaftar baru, ${waiting} permintaan pindah CG`} accessibilityHint="Buka Panel Admin">
          <Card style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.md }}>
            <View style={{ flex: 1 }}>
              <Text variant="bodyStrong">Perlu tindakan</Text>
              <Text variant="footnote" color={colors.textSecondary}>{pendingRegistrations.length} pendaftar baru · {waiting} permintaan pindah CG</Text>
            </View>
            <ChevronRight size={18} color={colors.textDisabled} />
          </Card>
        </PressableScale>
      ) : null}
      <Card>
        <CardTitle title="Rekap Pelayanan Member" action={<LinkAction label="Rekap lengkap" onPress={() => go('/admin?tab=rekap')} />} />
        {recap.length === 0 ? (
          <Text variant="callout" color={colors.textTertiary}>Belum ada presensi pelayanan.</Text>
        ) : (
          <List>
            {recap.slice(0, 4).map((r) => (
              <View key={r.roleName} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.sm, minHeight: 44 }}>
                <Text variant="bodyStrong" style={{ flex: 1 }}>{r.roleName}</Text>
                <Badge label={`${r.memberCount} anggota`} tone="blue" />
              </View>
            ))}
          </List>
        )}
      </Card>
      <Card>
        <CardTitle title="Semua Care Group" />
        <List>
          {careGroups.map((g) => (
            <View key={g.id} style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: 52, paddingVertical: space.xs }}>
              <IconTile icon={Users} tone="blue" size={36} round solid={false} />
              <View style={{ flex: 1 }}>
                <Text variant="bodyStrong">{g.name}</Text>
                <Text variant="footnote" color={colors.textTertiary}>Ketua: {g.leaderName}</Text>
              </View>
              <Badge label={`${g.memberCount} orang`} />
            </View>
          ))}
        </List>
      </Card>
      <AnnouncementsCard />
    </HomeFrame>
  );
}

export function CoachHome() {
  const { data: myCoachedGroups = [] } = useCareGroupsQuery();
  const items = useMemo<ShortcutItem[]>(() => [
    nav('Panel Pembinaan', ShieldCheck, 'purple', '/admin'),
    nav('Care Group', Users, 'blue', '/komsel'),
    nav('Temu Firman', BookOpenText, 'green', '/temu-firman'),
    nav('Jadwal', CalendarDays, 'teal', '/jadwal'),
    nav('Doa', HeartHandshake, 'magenta', '/doa'),
    nav('Profil', CircleUser, 'navy', '/profil'),
    nav('Pengaturan', Settings, 'slate', '/pengaturan'),
  ], []);
  return (
    <HomeFrame>
      <TemuFirmanCard />
      <Shortcuts items={items} />
      <Card>
        <Text variant="bodyStrong">
          {myCoachedGroups.length === 0 ? 'Belum ada Care Group yang ditugaskan' : `Kamu membina ${myCoachedGroups.length} Care Group`}
        </Text>
        <Text variant="callout" color={colors.textSecondary} style={{ marginTop: 4 }}>
          Buka Panel Pembinaan untuk melihat CG binaan, jadwal pembinaan, dan statistik gabungan.
        </Text>
      </Card>
      <AnnouncementsCard />
    </HomeFrame>
  );
}

export function MemberWithoutGroupHome() {
  const user = useAuthStore((state) => state.user);
  const items = useMemo<ShortcutItem[]>(() => [
    nav('Temu Firman', BookOpenText, 'green', '/temu-firman'),
    nav('Tentang SDA', Info, 'magenta', '/tentang'),
    nav('Pengaturan', Settings, 'slate', '/pengaturan'),
  ], []);
  if (!user) return null;
  return (
    <HomeFrame>
      <TemuFirmanCard />
      <Card>
        <Text variant="bodyStrong">Selamat datang di GKI Gejayan!</Text>
        <Text variant="callout" color={colors.textSecondary} style={{ marginTop: 4 }}>
          Akunmu berhasil dibuat. Tim kami akan segera menghubungkanmu dengan salah satu Care Group — pantau halaman ini untuk info selanjutnya.
        </Text>
      </Card>
      <Shortcuts cols={3} items={items} />
      <View style={{ gap: space.sm }}>
        <Text variant="headline" accessibilityRole="header">Faithful Journey</Text>
        <FaithfulJourneyCarousel />
      </View>
      <ServiceJourneyCard user={user} />
      <AnnouncementsCard />
    </HomeFrame>
  );
}
