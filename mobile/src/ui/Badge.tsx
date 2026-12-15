import { View } from 'react-native';
import type { LucideIcon } from 'lucide-react-native';
import { colors, tones, type Tone, radius } from './theme';
import { Text } from './Text';

export function Badge({ label, tone = 'ink', icon: Icon }: { label: string; tone?: Tone; icon?: LucideIcon }) {
  const t = tones[tone];
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, alignSelf: 'flex-start', backgroundColor: t.bg, borderRadius: radius.sm - 2, paddingHorizontal: 9, paddingVertical: 4, flexShrink: 0 }}>
      {Icon ? <Icon size={12} color={t.fg} strokeWidth={2.4} /> : null}
      <Text variant="caption" color={t.fg} numberOfLines={1}>{label}</Text>
    </View>
  );
}

/** Small numeric counter (tab counts, notification bell). */
export function CountDot({ count, tone = 'orange' }: { count: number; tone?: Tone }) {
  if (count <= 0) return null;
  return (
    <View style={{ minWidth: 20, height: 20, paddingHorizontal: 5, borderRadius: 10, backgroundColor: tones[tone].gradient[1], alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: colors.onPrimaryBorder }}>
      <Text variant="caption" color={colors.onPrimary} maxFontSizeMultiplier={1}>{count}</Text>
    </View>
  );
}
