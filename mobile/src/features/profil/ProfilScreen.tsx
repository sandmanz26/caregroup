import { useState } from 'react';
import Constants from 'expo-constants';
import { router } from 'expo-router';
import { HandHelping, Info, LogOut } from 'lucide-react-native';
import { useAuthStore } from '@/application/auth/authStore';
import { useLogout } from '@/application/auth/useAuth';
import { useCareGroupsQuery } from '@/application/care-group/queries';
import { useEventsQuery } from '@/application/event/queries';
import { useMyGrowthQuery } from '@/application/me/queries';
import { useMetaQuery } from '@/application/meta/queries';
import { useMyPelayananQuery } from '@/application/pelayanan/queries';
import type { AuthenticatedUser } from '@/domain/entities/auth';
import { Card, IconTile, List, ListRow, Screen, Text, colors, space } from '@/ui';
import { LogoutSheet } from './LogoutSheet';
import { ProfileHero } from './ProfileHero';
import { FullInfoCard, GrowthCard, JourneyCard, TrainingCard } from './ProfileSections';

function ProfilContent({ user }: { user: AuthenticatedUser }) {
  const logout = useLogout();
  const metaQuery = useMetaQuery();
  const growthQuery = useMyGrowthQuery();
  const growth = growthQuery.data;
  const eventsQuery = useEventsQuery();
  const events = eventsQuery.data ?? [];
  const pelayananQuery = useMyPelayananQuery();
  const careGroupsQuery = useCareGroupsQuery();
  const [showFullInfo, setShowFullInfo] = useState(false);
  const [confirmLogout, setConfirmLogout] = useState(false);

  const checkinCount = pelayananQuery.data?.length ?? 0;
  const careGroupName = careGroupsQuery.data?.find((g) => g.id === user.careGroupId)?.name ?? '-';
  const presensiHref = user.role === 'jemaat' ? '/presensi' : '/presensi-pelayanan';
  const version = Constants.expoConfig?.version;
  const roleLabel = metaQuery.data?.roleLabels[user.role] ?? '';

  return (
    <Screen>
      <ProfileHero
        name={user.name}
        initials={user.initials}
        roleLabel={roleLabel}
        phone={user.phone}
        showFullInfo={showFullInfo}
        onToggleFullInfo={() => setShowFullInfo((v) => !v)}
        onOpenSettings={() => router.push('/pengaturan')}
      />

      {showFullInfo ? <FullInfoCard user={user} careGroupName={careGroupName} /> : null}
      {user.journeyStageId ? <JourneyCard stageId={user.journeyStageId} /> : null}
      {growth ? <GrowthCard dates={growth.growthDates} events={events} /> : null}
      <TrainingCard trainings={growth?.otherTrainings ?? []} />

      <Card style={{ paddingVertical: space.xs }}>
        <List>
          <ListRow
            title="Presensi Pelayanan"
            subtitle={`${checkinCount} kali tercatat · diisi sendiri`}
            leading={<IconTile icon={HandHelping} tone="orange" size={40} solid={false} />}
            onPress={() => router.push(presensiHref)}
          />
          <ListRow
            title="Tentang Tim SDA & Care Group"
            subtitle="Peran pelayanan & ajukan pelayananmu"
            leading={<IconTile icon={Info} tone="teal" size={40} solid={false} />}
            onPress={() => router.push('/tentang')}
          />
          <ListRow
            title="Keluar"
            leading={<IconTile icon={LogOut} tone="slate" size={40} solid={false} />}
            chevron={false}
            onPress={() => setConfirmLogout(true)}
            accessibilityHint="Meminta konfirmasi sebelum keluar"
          />
        </List>
      </Card>

      <Card style={{ gap: 2 }}>
        <Text variant="footnote" color={colors.textTertiary}>GKI Gejayan · Tim Sumber Daya Aktifis (SDA)</Text>
        <Text variant="footnote" color={colors.textTertiary}>Shema App{version ? ` · v${version}` : ''}</Text>
      </Card>

      <LogoutSheet
        visible={confirmLogout}
        onClose={() => setConfirmLogout(false)}
        onConfirm={() => {
          setConfirmLogout(false);
          void logout();
        }}
      />
    </Screen>
  );
}

export default function ProfilScreen() {
  const user = useAuthStore((state) => state.user);
  if (!user) return null;
  return <ProfilContent user={user} />;
}
