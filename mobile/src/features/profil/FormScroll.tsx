import type { ReactNode } from 'react';
import { Platform, ScrollView } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, space } from '@/ui';

/**
 * Scroll container for stack screens that contain forms. Same gutters as `Screen`, plus
 * `automaticallyAdjustKeyboardInsets` so the focused field scrolls above the keyboard.
 * (`Screen` does not expose that prop — see report.)
 */
export function FormScroll({ children }: { children: ReactNode }) {
  const insets = useSafeAreaInsets();
  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.bg }}
      contentInsetAdjustmentBehavior="automatic"
      automaticallyAdjustKeyboardInsets
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
      contentContainerStyle={{
        paddingTop: space.sm,
        paddingBottom: space.xxxl + (Platform.OS === 'ios' ? 0 : insets.bottom),
        paddingHorizontal: space.lg,
        gap: space.lg,
      }}
    >
      {children}
    </ScrollView>
  );
}
