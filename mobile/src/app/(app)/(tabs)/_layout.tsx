import { NativeTabs } from 'expo-router/native-tabs';
import { useAuthStore } from '@/application/auth/authStore';
import { colors, palette, fonts } from '@/ui';

/**
 * Five tabs max (iOS/Android convention). Members get Presensi; Leader/Admin/Coach get Admin.
 * Other destinations (Jadwal, Doa, Pengaturan, Tentang) are pushed stack screens — see prd.md Decision Log #23.
 */
export default function TabsLayout() {
  const user = useAuthStore((state) => state.user);
  const isMember = user?.role === 'jemaat';
  return (
    <NativeTabs
      tintColor={palette.blue600}
      iconColor={{ default: colors.textTertiary, selected: palette.blue600 }}
      labelStyle={{ default: { fontFamily: fonts.semibold, fontSize: 11 }, selected: { fontFamily: fonts.bold, fontSize: 11, color: palette.blue600 } }}
      indicatorColor={palette.blue100}
      backgroundColor={colors.surface}
    >
      <NativeTabs.Trigger name="index">
        <NativeTabs.Trigger.Icon sf={{ default: 'house', selected: 'house.fill' }} md="home" />
        <NativeTabs.Trigger.Label>Home</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="komsel">
        <NativeTabs.Trigger.Icon sf={{ default: 'person.3', selected: 'person.3.fill' }} md="groups" />
        <NativeTabs.Trigger.Label>Care Group</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="temu-firman">
        <NativeTabs.Trigger.Icon sf={{ default: 'book', selected: 'book.fill' }} md="menu_book" />
        <NativeTabs.Trigger.Label>Firman</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="presensi" hidden={!isMember}>
        <NativeTabs.Trigger.Icon sf={{ default: 'hand.raised', selected: 'hand.raised.fill' }} md="volunteer_activism" />
        <NativeTabs.Trigger.Label>Presensi</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="admin" hidden={isMember}>
        <NativeTabs.Trigger.Icon sf={{ default: 'checkmark.shield', selected: 'checkmark.shield.fill' }} md="admin_panel_settings" />
        <NativeTabs.Trigger.Label>Admin</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="profil">
        <NativeTabs.Trigger.Icon sf={{ default: 'person.crop.circle', selected: 'person.crop.circle.fill' }} md="account_circle" />
        <NativeTabs.Trigger.Label>Profil</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
