import { useState } from 'react';
import Constants from 'expo-constants';
import { router } from 'expo-router';
import { HandHelping, Info, LogOut } from 'lucide-react-native';
import { roleLabels } from '@/domain/data/seed';
import { useApp } from '@/store';
import { Card, IconTile, List, ListRow, Screen, Text, colors, space } from '@/ui';
import type { User } from '@/domain/types';
import { LogoutSheet } from './LogoutSheet';
import { ProfileHero } from './ProfileHero';
import { FullInfoCard, GrowthCard, JourneyCard, TrainingCard } from './ProfileSections';

const NO_DATES = {};
const NO_TRAININGS: never[] = [];

function ProfilContent({ user }: { user: User }) {
  const { logout, pelayananCheckins, myCareGroup, events, growthDates, otherTrainings } = useApp();
  const [showFullInfo, setShowFullInfo] = useState(false);
  const [confirmLogout, setConfirmLogout] = useState(false);

  const checkinCount = user.memberId ? pelayananCheckins.filter((c) => c.memberId === user.memberId).length : 0;
  const presensiHref = user.role === 'jemaat' ? '/presensi' : '/presensi-pelayanan';
  const version = Constants.expoConfig?.version;

  return (
    <Screen>
      <ProfileHero
        name={user.name}
        initials={user.initials}
        roleLabel={roleLabels[user.role]}
        phone={user.phone}
        showFullInfo={showFullInfo}
        onToggleFullInfo={() => setShowFullInfo((v) => !v)}
        onOpenSettings={() => router.push('/pengaturan')}
      />

      {showFullInfo ? <FullInfoCard user={user} careGroup={myCareGroup} /> : null}
      {user.journeyStageId ? <JourneyCard stageId={user.journeyStageId} /> : null}
      <GrowthCard dates={growthDates[user.id] ?? NO_DATES} events={events} />
      <TrainingCard trainings={otherTrainings[user.id] ?? NO_TRAININGS} />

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
          logout();
        }}
      />
    </Screen>
  );
}

export default function ProfilScreen() {
  const { user } = useApp();
  if (!user) return null;
  return <ProfilContent user={user} />;
}
