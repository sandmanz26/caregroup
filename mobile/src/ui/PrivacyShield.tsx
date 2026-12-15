import { useEffect, useState } from 'react';
import { AppState, Platform, StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import * as ScreenCapture from 'expo-screen-capture';
import { DEMO_MODE } from '@/platform/config';
import { log } from '@/platform/log';
import { colors } from './theme';

const LOGO = require('../../assets/logo-shema.png') as number;

/**
 * Keeps personal data out of the OS app-switcher / recents thumbnail.
 *
 * - iOS: a branded blank view covers the app whenever AppState is 'inactive' or 'background' (that is
 *   when iOS takes the snapshot), plus the native blur from expo-screen-capture as a second layer for
 *   interruptions the JS side can miss (Control Center, Siri, incoming call). Screenshots/recording
 *   are NOT blocked on iOS — that would be intrusive for a members' app.
 * - Android: the recents thumbnail can only be hidden with FLAG_SECURE, which
 *   `preventScreenCaptureAsync` sets. It is applied while a user is signed in (`protect`) and, as a
 *   side effect, also blocks screenshots on those screens. Skipped in demo mode (fake data; lets
 *   designers take screenshots). The overlay below is still drawn on Android for the 'background' state.
 */
export function PrivacyShield({ protect }: { protect: boolean }) {
  const [covered, setCovered] = useState(AppState.currentState !== 'active');

  useEffect(() => {
    const sub = AppState.addEventListener('change', (next) => setCovered(next !== 'active'));
    return () => sub.remove();
  }, []);

  useEffect(() => {
    if (Platform.OS !== 'ios') return;
    void ScreenCapture.enableAppSwitcherProtectionAsync(0.9).catch((e) => log.warn('app switcher protection failed', e));
    return () => {
      void ScreenCapture.disableAppSwitcherProtectionAsync().catch(() => undefined);
    };
  }, []);

  useEffect(() => {
    if (Platform.OS !== 'android' || DEMO_MODE || !protect) return;
    void ScreenCapture.preventScreenCaptureAsync('shema-pii').catch((e) => log.warn('FLAG_SECURE failed', e));
    return () => {
      void ScreenCapture.allowScreenCaptureAsync('shema-pii').catch(() => undefined);
    };
  }, [protect]);

  if (!covered) return null;
  return (
    <View
      pointerEvents="auto"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[StyleSheet.absoluteFill, { backgroundColor: colors.bg, alignItems: 'center', justifyContent: 'center', zIndex: 1000, elevation: 1000 }]}
    >
      <Image source={LOGO} style={{ width: 96, height: 96 }} contentFit="contain" />
    </View>
  );
}
