import { useCallback, useMemo, useRef } from 'react';
import { type LayoutChangeEvent, type ScrollViewInstance, View } from 'react-native';
import { useIsFocused } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { BookOpenText, CalendarDays, CircleHelp, CircleUser, HandHelping, HeartHandshake, Info, Settings, ShieldCheck, Users } from 'lucide-react-native';
import { useAuthStore } from '@/application/auth/authStore';
import { useCareGroupDetailQuery } from '@/application/care-group/queries';
import type { AppHref } from '@/domain/types';
import { TODAY, computeAttendanceStats } from '@/domain/logic';
import { Card, Text, colors, space } from '@/ui';
import { AttendanceReminderCard, AnnouncementsCard, MembershipCard, NextMeetingCard, RecentActivityCard, ServiceJourneyCard, TemuFirmanCard, WartaAndContacts } from './cards';
import { HomeFrame } from './HomeFrame';
import { go } from './navigation';
import { CoachHome, MemberWithoutGroupHome, SuperAdminHome } from './RoleHomes';
import { QASection } from './QASection';
import { ShortcutGrid, type ShortcutItem } from './ShortcutGrid';
import { FaithfulJourneyCarousel } from '../shared/FaithfulJourney';

function MemberHome() {
  const user = useAuthStore((state) => state.user);
  const { data: myCareGroup } = useCareGroupDetailQuery(user?.careGroupId);
  const scrollRef = useRef<ScrollViewInstance>(null);
  const bodyY = useRef(0);
  const qaY = useRef(0);

  const scrollToQA = useCallback(() => {
    scrollRef.current?.scrollTo({ y: Math.max(0, bodyY.current + qaY.current - space.lg), animated: true });
  }, []);

  const stats = useMemo(
    () => (myCareGroup && user ? computeAttendanceStats(myCareGroup.meetings, user.memberId ?? '') : null),
    [myCareGroup, user],
  );
  const nextMeeting = useMemo(() => myCareGroup?.meetings.find((m) => m.date >= TODAY) ?? myCareGroup?.meetings[0], [myCareGroup]);

  const isLeader = user?.role === 'admin';
  const isMember = user?.role === 'jemaat';
  // Presensi tab exists for members only; leaders open the service check-in stack screen.
  const presensiHref = isMember ? '/presensi' : '/presensi-pelayanan';
  const items = useMemo<ShortcutItem[]>(() => {
    const to = (label: string, icon: ShortcutItem['icon'], tone: ShortcutItem['tone'], href: AppHref): ShortcutItem => ({ label, icon, tone, onPress: () => go(href) });
    return [
      to('Temu Firman', BookOpenText, 'green', '/temu-firman'),
      to('Care Group', Users, 'blue', '/komsel'),
      to('Presensi', HandHelping, 'orange', presensiHref),
      isLeader ? to('Jadwal', CalendarDays, 'teal', '/jadwal') : to('Pelayanan', HeartHandshake, 'red', '/tentang'),
      isLeader ? to('Panel Admin', ShieldCheck, 'purple', '/admin') : to('Profil', CircleUser, 'navy', '/profil'),
      { label: 'Q&A', icon: CircleHelp, tone: 'amber', onPress: scrollToQA },
      to('Pengaturan', Settings, 'slate', '/pengaturan'),
      isLeader ? to('Profil', CircleUser, 'navy', '/profil') : to('Tentang SDA', Info, 'magenta', '/tentang'),
    ];
  }, [isLeader, presensiHref, scrollToQA]);

  if (!user || !myCareGroup || !stats) return null;

  return (
    <HomeFrame
      scrollRef={scrollRef}
      onBodyLayout={(e: LayoutChangeEvent) => { bodyY.current = e.nativeEvent.layout.y; }}
      streak={stats.streak}
      streakDetail={`${stats.totalHadir} dari ${stats.totalPertemuan} pertemuan terakhir`}
    >
      {isLeader ? <AttendanceReminderCard /> : null}
      <TemuFirmanCard />
      <Card><ShortcutGrid items={items} /></Card>
      <View style={{ gap: space.sm }}>
        <Text variant="headline" accessibilityRole="header">
          Faithful Journey <Text variant="callout" color={colors.textTertiary}>· ketuk untuk penjelasan</Text>
        </Text>
        <FaithfulJourneyCarousel />
      </View>
      <ServiceJourneyCard user={user} showCurrent />
      <MembershipCard user={user} stats={stats} />
      {nextMeeting ? <NextMeetingCard group={myCareGroup} meeting={nextMeeting} /> : null}
      <AnnouncementsCard />
      <WartaAndContacts />
      <QASection onLayout={(e) => { qaY.current = e.nativeEvent.layout.y; }} />
      <RecentActivityCard />
    </HomeFrame>
  );
}

/** The role-specific home body. */
function HomeBody() {
  const user = useAuthStore((state) => state.user);
  const { data: myCareGroup, isLoading } = useCareGroupDetailQuery(user?.careGroupId);
  if (!user) return null;
  if (user.role === 'super_admin') return <SuperAdminHome />;
  if (user.role === 'coach') return <CoachHome />;
  if (user.careGroupId && isLoading) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.bg, alignItems: 'center', justifyContent: 'center' }}>
        <Text variant="callout" color={colors.textSecondary}>Memuat data Care Group...</Text>
      </View>
    );
  }
  if (!myCareGroup) return <MemberWithoutGroupHome />;
  return <MemberHome />;
}

/**
 * Home tab. The hero header is dark, so while this tab is focused a declarative light status bar is
 * mounted on top of the root's dark one (expo-status-bar uses the most recently mounted instance).
 */
export default function HomeScreen() {
  const focused = useIsFocused();
  return (
    <>
      {focused ? <StatusBar style="light" /> : null}
      <HomeBody />
    </>
  );
}
