import { memo, useMemo, useState } from 'react';
import { View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Bell, LogOut } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { AppHref } from '@/domain/types';
import { useApp } from '@/store';
import { DEMO_HOUR, TODAY, buildNotifications, formatLongDate, greetingForHour, greetingName } from '@/domain/logic';
import { Button, CountDot, IconButton, ListRow, List, PressableScale, Sheet, Text, glass, heroGradient, palette, radius, shadow, space, tones, colors, fonts } from '@/ui';
import { go } from './navigation';
import { RootIcon } from './RootIcon';

type SheetKind = 'notif' | 'streak' | 'exit' | null;

/** Space the hero extends below its content so the first body card can overlap it. */
export const HERO_OVERLAP = 40;

type Props = {
  /** Attendance streak; null hides the streak button (users without a Care Group). */
  streak?: number | null;
  streakDetail?: string;
};

function HomeHeaderBase({ streak = null, streakDetail = '' }: Props) {
  const insets = useSafeAreaInsets();
  const { user, logout, careGroups, renunganList, bibleReadingCheckins, serviceApplications, pendingRegistrations, transferRequests, events } = useApp();
  const [sheet, setSheet] = useState<SheetKind>(null);

  const notifications = useMemo(
    () => (user ? buildNotifications({ careGroups, renunganList, bibleReadingCheckins, serviceApplications, pendingRegistrations, transferRequests, events }, user) : []),
    [user, careGroups, renunganList, bibleReadingCheckins, serviceApplications, pendingRegistrations, transferRequests, events],
  );
  if (!user) return null;

  const close = () => setSheet(null);
  const openNotification = (href?: AppHref) => {
    close();
    if (href) go(href);
  };

  return (
    <>
      <LinearGradient
        colors={heroGradient}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={{
          paddingTop: insets.top + space.lg,
          paddingHorizontal: space.xl,
          paddingBottom: space.xxl + HERO_OVERLAP,
          borderBottomLeftRadius: radius.xl,
          borderBottomRightRadius: radius.xl,
        }}
      >
        <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: space.md }}>
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text variant="callout" color={glass.textMuted}>{formatLongDate(TODAY)}</Text>
            <Text variant="title" color={colors.onPrimary} accessibilityRole="header" style={{ marginTop: space.xs }}>
              {greetingForHour(DEMO_HOUR)}, {greetingName(user.name)}
            </Text>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
            <View>
              <IconButton icon={Bell} tone="glass" size={40} onPress={() => setSheet('notif')}
                label={notifications.length > 0 ? `Notifikasi, ${notifications.length} baru` : 'Notifikasi'} />
              {notifications.length > 0 ? (
                <View pointerEvents="none" style={{ position: 'absolute', top: -6, right: -6 }}><CountDot count={notifications.length} /></View>
              ) : null}
            </View>
            {streak != null ? (
              <PressableScale onPress={() => setSheet('streak')} accessibilityLabel={`Streak kehadiran komsel, ${streak}`} hitSlop={2}
                style={{ height: 40, minWidth: 44, paddingHorizontal: space.md, borderRadius: 20, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6,
                  backgroundColor: glass.warmFill, borderWidth: 1, borderColor: glass.warmBorder }}>
                <RootIcon size={18} color={palette.orange100} />
                <Text variant="subhead" color={palette.orange100} weight={fonts.extrabold}>{streak}</Text>
              </PressableScale>
            ) : null}
            <IconButton icon={LogOut} tone="glass" size={40} onPress={() => setSheet('exit')} label="Keluar aplikasi" />
          </View>
        </View>
      </LinearGradient>

      <Sheet visible={sheet === 'notif'} onClose={close} title="Notifikasi">
        {notifications.length === 0 ? (
          <Text variant="callout" color={colors.textTertiary}>Belum ada notifikasi.</Text>
        ) : (
          <List>
            {notifications.map((n) => (
              <ListRow key={n.id} title={n.title} subtitle={n.sub} numberOfLines={3}
                onPress={n.href ? () => openNotification(n.href) : undefined} chevron={!!n.href} />
            ))}
          </List>
        )}
      </Sheet>

      <Sheet visible={sheet === 'streak'} onClose={close} title="Streak kehadiran komsel">
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.lg }}>
          <LinearGradient colors={tones.orange.gradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
            style={[{ width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center' }, shadow.card]}>
            <RootIcon size={26} />
          </LinearGradient>
          <View style={{ flex: 1 }}>
            <Text variant="title">{streak ?? 0} <Text variant="callout" color={colors.textTertiary}>kali berturut-turut</Text></Text>
            <Text variant="callout" color={colors.textSecondary}>{streakDetail}</Text>
          </View>
        </View>
        <Text variant="callout" color={colors.textSecondary}>
          Streak bertambah setiap kali kamu hadir di pertemuan Care Group secara berurutan, dan terputus kalau satu pertemuan terlewat.
        </Text>
      </Sheet>

      <Sheet visible={sheet === 'exit'} onClose={close} title="Keluar dari aplikasi?">
        <Text variant="callout" color={colors.textSecondary}>
          Kamu hanya keluar dari sesi ini. <Text variant="callout" weight={fonts.bold}>Data dan progresmu tetap tersimpan</Text> — masuk lagi kapan saja dengan Nomor WA dan kata sandimu.
        </Text>
        <View style={{ flexDirection: 'row', gap: space.sm, marginTop: space.sm }}>
          <Button label="Batal" variant="secondary" onPress={close} style={{ flex: 1 }} block />
          <Button label="Keluar" icon={LogOut} onPress={() => { close(); logout(); }} style={{ flex: 1 }} block />
        </View>
      </Sheet>
    </>
  );
}

export const HomeHeader = memo(HomeHeaderBase);
