import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Image } from 'expo-image';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { PressableScale, Text, colors, palette, space } from '@/ui';

const LOGO = require('../../../assets/logo-shema.png') as number;

type AuthShellProps = {
  children: ReactNode;
  logoSize?: number;
  /** True when the navigator already draws a header (so we don't add the top inset twice). */
  hasNavHeader?: boolean;
};

/** Shared frame for the signed-out screens: soft gradient, logo, keyboard-safe centred column. */
export function AuthShell({ children, logoSize = 112, hasNavHeader }: AuthShellProps) {
  const insets = useSafeAreaInsets();
  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <LinearGradient
        colors={[palette.orange50, palette.ink50, palette.blue50]}
        start={{ x: 0.9, y: 0 }}
        end={{ x: 0.1, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      <ScrollView
        automaticallyAdjustKeyboardInsets
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={{
          flexGrow: 1,
          justifyContent: 'center',
          paddingTop: hasNavHeader ? space.lg : insets.top + space.xl,
          paddingBottom: insets.bottom + space.xl,
          paddingHorizontal: space.lg,
        }}
      >
        <View style={{ width: '100%', maxWidth: 420, alignSelf: 'center', gap: space.xl }}>
          <View style={{ alignItems: 'center', gap: space.sm }}>
            <Image
              source={LOGO}
              contentFit="contain"
              style={{ width: logoSize, height: logoSize }}
              accessibilityLabel="Shema · GKI Gejayan"
            />
          </View>
          {children}
        </View>
      </ScrollView>
    </View>
  );
}

/** "Baru pertama kali di sini? Daftar akun" — plain text followed by a 44pt link. */
export function AuthLink({ prefix, label, onPress }: { prefix?: string; label: string; onPress: () => void }) {
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'center', columnGap: space.xs }}>
      {prefix ? <Text variant="callout" color={colors.textSecondary}>{prefix}</Text> : null}
      <PressableScale
        onPress={onPress}
        pressScale={0.97}
        accessibilityRole="link"
        accessibilityLabel={label}
        style={{ minHeight: 44, justifyContent: 'center', paddingHorizontal: space.xs }}
      >
        <Text variant="bodyStrong" color={colors.link}>{label}</Text>
      </PressableScale>
    </View>
  );
}
