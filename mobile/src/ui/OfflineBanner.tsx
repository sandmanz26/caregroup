import { View } from 'react-native';
import { WifiOff } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useOnline } from '@/platform/network';
import { Text } from './Text';
import { palette, space } from './theme';

export const OFFLINE_MESSAGE = 'Kamu sedang offline. Perubahan disimpan di perangkat dan akan disinkronkan saat online.';

/**
 * Strip shown at the very top of the app while the device is offline. It takes its own space (and
 * the status-bar inset) so the screens below are laid out under it, not covered by it.
 */
export function OfflineBanner() {
  const online = useOnline();
  const insets = useSafeAreaInsets();
  if (online) return null;
  return (
    <View
      accessibilityRole="alert"
      accessibilityLiveRegion="polite"
      style={{
        backgroundColor: palette.navy900,
        paddingTop: insets.top + space.xs,
        paddingBottom: space.xs,
        paddingHorizontal: space.md,
        flexDirection: 'row',
        alignItems: 'center',
        gap: space.sm,
      }}
    >
      <WifiOff size={16} color={palette.white} />
      <Text variant="footnote" color={palette.white} style={{ flex: 1 }}>{OFFLINE_MESSAGE}</Text>
    </View>
  );
}
