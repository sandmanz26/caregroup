import { useCallback, useState } from 'react';
import { View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useApp } from '@/store';
import { Card, IconTile, PressableScale, Screen, Sheet, Text, colors, space } from '@/ui';
import { Anggota } from './components/Anggota';
import { InfoUmum } from './components/InfoUmum';
import { Jobdesk } from './components/Jobdesk';
import { AttendanceSection } from '@/features/shared/attendance';
import { KomselHero } from './components/KomselHero';
import { Materi } from './components/Materi';
import { Pertumbuhan } from './components/Pertumbuhan';
import { parseSection, SECTIONS, type SectionId } from './sections';

function SectionGrid({ onOpen }: { onOpen: (id: SectionId) => void }) {
  return (
    <Card>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', rowGap: space.lg }}>
        {SECTIONS.map((s) => (
          <PressableScale key={s.id} onPress={() => onOpen(s.id)} haptic accessibilityLabel={s.label}
            style={{ width: '33.333%', alignItems: 'center', gap: space.sm, minHeight: 44 }}>
            <IconTile icon={s.icon} tone={s.tone} size={56} />
            <Text variant="caption" align="center" numberOfLines={2}>{s.label}</Text>
          </PressableScale>
        ))}
      </View>
      <Text variant="footnote" color={colors.textTertiary} align="center" style={{ marginTop: space.lg }}>
        Ketuk ikon untuk melihat penjelasan lengkapnya.
      </Text>
    </Card>
  );
}

const NO_GROUP_SUBTITLE = {
  super_admin: 'Kelola komsel lewat Panel Admin.',
  coach: 'Kelola Care Group binaanmu lewat Panel Pembinaan.',
  admin: 'Kamu belum tergabung dengan Care Group. Berikut info umum sambil menunggu penempatan.',
  jemaat: 'Kamu belum tergabung dengan Care Group. Berikut info umum sambil menunggu penempatan.',
} as const;

/** Komsel tab. Deep link: `/komsel?tab=kehadiran` opens that section's sheet. */
export default function KomselScreen() {
  const { user, myCareGroup, careGroups, materi } = useApp();
  const { tab } = useLocalSearchParams<{ tab?: string }>();
  const [openId, setOpenId] = useState<SectionId | null>(() => parseSection(tab));

  // Re-sync when the deep-link param changes (adjusting state during render, not in an effect).
  const [seenTab, setSeenTab] = useState(tab);
  if (tab !== seenTab) {
    setSeenTab(tab);
    setOpenId(parseSection(tab));
  }

  const close = useCallback(() => {
    setOpenId(null);
    if (tab) router.setParams({ tab: undefined });
  }, [tab]);

  if (!user) return null;
  const isLeader = user.role === 'admin' || user.role === 'super_admin';

  if (!myCareGroup) {
    return (
      <Screen title="Program Care Group" subtitle={NO_GROUP_SUBTITLE[user.role]}>
        <InfoUmum careGroups={careGroups} />
        <Jobdesk careGroup={null} />
      </Screen>
    );
  }

  const openDef = SECTIONS.find((s) => s.id === openId);
  return (
    <Screen overline={myCareGroup.category} title={myCareGroup.name}>
      <KomselHero careGroup={myCareGroup} />
      <SectionGrid onOpen={setOpenId} />
      <Sheet visible={!!openDef} onClose={close} title={openDef?.label} scroll={openId !== 'anggota'}>
        {openId === 'info' ? <InfoUmum careGroups={careGroups} /> : null}
        {openId === 'jobdesk' ? <Jobdesk careGroup={myCareGroup} /> : null}
        {openId === 'anggota' ? <Anggota careGroup={myCareGroup} /> : null}
        {openId === 'kehadiran' ? <AttendanceSection group={myCareGroup} canEdit={isLeader} emptyBody="Pertemuan komsel akan muncul di sini." /> : null}
        {openId === 'pertumbuhan' ? <Pertumbuhan user={user} /> : null}
        {openId === 'materi' ? <Materi items={materi} /> : null}
      </Sheet>
    </Screen>
  );
}
