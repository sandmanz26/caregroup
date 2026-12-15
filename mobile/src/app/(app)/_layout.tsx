import { Stack } from 'expo-router';
import { ErrorFallback } from '@/features/shared/ErrorFallback';
import { colors, fonts } from '@/ui';

/** Friendly error screen for failures inside the signed-in area. */
export { ErrorFallback as ErrorBoundary };

/** Signed-in area: tab navigator plus pushed "stack" screens with a native back header. */
export default function AppLayout() {
  return (
    <Stack
      screenOptions={{
        contentStyle: { backgroundColor: colors.bg },
        headerLargeTitle: true,
        headerLargeTitleShadowVisible: false,
        headerShadowVisible: false,
        headerTransparent: false,
        headerStyle: { backgroundColor: colors.bg },
        headerLargeStyle: { backgroundColor: colors.bg },
        headerTitleStyle: { fontFamily: fonts.bold, color: colors.text },
        headerLargeTitleStyle: { fontFamily: fonts.extrabold, color: colors.text },
        headerBackButtonDisplayMode: 'minimal',
        headerTintColor: colors.link,
      }}
    >
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen name="pengaturan" options={{ title: 'Pengaturan' }} />
      <Stack.Screen name="tentang" options={{ title: 'Tim SDA' }} />
      <Stack.Screen name="jadwal" options={{ title: 'Jadwal' }} />
      <Stack.Screen name="doa" options={{ title: 'Pokok Doa' }} />
      <Stack.Screen name="presensi-pelayanan" options={{ title: 'Presensi' }} />
    </Stack>
  );
}
