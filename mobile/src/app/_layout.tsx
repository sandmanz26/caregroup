import { useEffect, useState, type ReactNode } from 'react';
import { ActivityIndicator, Platform, View } from 'react-native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaInsetsContext, SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  useFonts,
  PlusJakartaSans_400Regular,
  PlusJakartaSans_500Medium,
  PlusJakartaSans_600SemiBold,
  PlusJakartaSans_700Bold,
  PlusJakartaSans_800ExtraBold,
} from '@expo-google-fonts/plus-jakarta-sans';
import { useAuthStore } from '@/application/auth/authStore';
import { AppServicesProvider } from '@/application/services/AppServicesProvider';
import { useUiStore } from '@/application/ui/uiStore';
import { authRepository } from '@/infrastructure/repositories/AuthRepositoryImpl';
import { announcementRepository } from '@/infrastructure/repositories/AnnouncementRepositoryImpl';
import { careGroupRepository } from '@/infrastructure/repositories/CareGroupRepositoryImpl';
import { eventRepository } from '@/infrastructure/repositories/EventRepositoryImpl';
import { materiRepository } from '@/infrastructure/repositories/MateriRepositoryImpl';
import { pelayananRepository } from '@/infrastructure/repositories/PelayananRepositoryImpl';
import { prayerRepository } from '@/infrastructure/repositories/PrayerRepositoryImpl';
import { renunganRepository } from '@/infrastructure/repositories/RenunganRepositoryImpl';
import { serviceApplicationRepository } from '@/infrastructure/repositories/ServiceApplicationRepositoryImpl';
import { transferRepository } from '@/infrastructure/repositories/TransferRepositoryImpl';
import { userRepository } from '@/infrastructure/repositories/UserRepositoryImpl';
import { remoteSyncService } from '@/infrastructure/sync/remoteSyncService';
import { meRepository } from '@/infrastructure/repositories/MeRepositoryImpl';
import { metaRepository } from '@/infrastructure/repositories/MetaRepositoryImpl';
import { authSessionStorage } from '@/infrastructure/storage/authSessionStorage';
import { AuthProvider } from '@/presentation/providers/AuthProvider';
import { QueryProvider } from '@/presentation/providers/QueryProvider';
import { SyncProvider } from '@/presentation/providers/SyncProvider';
import { ErrorFallback } from '@/features/shared/ErrorFallback';
import { STARTUP } from '@/infrastructure/config/appConfig';
import { log } from '@/platform/log';
import { useOnline } from '@/platform/network';
import { FontScaleProvider, OfflineBanner, PrivacyShield, Text, colors, space } from '@/ui';

// Reactotron: development-only, kept out of production/test/web bundles.
if (__DEV__ && process.env.NODE_ENV !== 'test' && Platform.OS !== 'web') {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  require('@/platform/reactotron');
}

void SplashScreen.preventAutoHideAsync();

/** Friendly error screen for anything that throws while rendering the app. */
export { ErrorFallback as ErrorBoundary };

/** Flips to true after `ms`, so startup can't wait forever on fonts or storage. */
function useElapsed(ms: number): boolean {
  const [elapsed, setElapsed] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setElapsed(true), ms);
    return () => clearTimeout(t);
  }, [ms]);
  return elapsed;
}

/** Shown (splash already hidden) when storage is still opening after the startup timeout. */
function StillLoading() {
  return (
    <View accessibilityLiveRegion="polite" style={{ flex: 1, backgroundColor: colors.bg, alignItems: 'center', justifyContent: 'center', gap: space.md, padding: space.xxl }}>
      <ActivityIndicator color={colors.primary} />
      <Text variant="callout" color={colors.textSecondary} align="center">Masih menyiapkan datamu…</Text>
    </View>
  );
}

/** While the offline banner is showing it already covers the status bar, so screens below get a zero top inset. */
function BelowBanner({ children }: { children: ReactNode }) {
  const online = useOnline();
  const insets = useSafeAreaInsets();
  return (
    <SafeAreaInsetsContext.Provider value={online ? insets : { ...insets, top: 0 }}>{children}</SafeAreaInsetsContext.Provider>
  );
}

function RootNavigator() {
  const { user, hydrated: authHydrated } = useAuthStore();
  const fontScale = useUiStore((state) => state.fontScale);
  useEffect(() => {
    void useUiStore.getState().hydrateFontScale();
  }, []);
  const [fontsLoaded, fontError] = useFonts({
    PlusJakartaSans_400Regular,
    PlusJakartaSans_500Medium,
    PlusJakartaSans_600SemiBold,
    PlusJakartaSans_700Bold,
    PlusJakartaSans_800ExtraBold,
  });
  const timedOut = useElapsed(STARTUP.SPLASH_TIMEOUT_MS);
  // A font failure (or a font that never arrives) falls back to system fonts instead of blocking.
  const fontsSettled = fontsLoaded || !!fontError || timedOut;
  const ready = authHydrated && fontsSettled;
  // The splash always goes away: when ready, or at the timeout (then we show StillLoading below).
  const hideSplash = ready || timedOut;

  useEffect(() => {
    if (fontError) log.warn('fonts failed, using system fonts', fontError);
  }, [fontError]);

  useEffect(() => {
    if (hideSplash) void SplashScreen.hideAsync();
  }, [hideSplash]);

  if (!ready) return timedOut ? <StillLoading /> : null;

  return (
    <FontScaleProvider value={fontScale}>
      <StatusBar style="dark" />
      <View style={{ flex: 1, backgroundColor: colors.bg }}>
        <OfflineBanner />
        <BelowBanner>
          <View style={{ flex: 1 }}>
            <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg } }}>
              <Stack.Protected guard={!!user}>
                <Stack.Screen name="(app)" />
              </Stack.Protected>
              <Stack.Protected guard={!user}>
                <Stack.Screen name="(auth)" />
              </Stack.Protected>
            </Stack>
          </View>
        </BelowBanner>
      </View>
      <PrivacyShield protect={!!user} />
    </FontScaleProvider>
  );
}

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <QueryProvider>
          <AppServicesProvider
            services={{
              authRepository,
              sessionStore: authSessionStorage,
              metaRepository,
              careGroupRepository,
              meRepository,
              eventRepository,
              announcementRepository,
              materiRepository,
              renunganRepository,
              prayerRepository,
              transferRepository,
              serviceApplicationRepository,
              pelayananRepository,
              userRepository,
              syncService: remoteSyncService,
            }}
          >
            <AuthProvider>
              <SyncProvider>
                <RootNavigator />
              </SyncProvider>
            </AuthProvider>
          </AppServicesProvider>
        </QueryProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
