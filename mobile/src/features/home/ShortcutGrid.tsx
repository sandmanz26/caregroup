import { View } from 'react-native';
import type { LucideIcon } from 'lucide-react-native';
import { IconTile, PressableScale, Text, palette, space, type Tone } from '@/ui';

export type ShortcutItem = { label: string; icon: LucideIcon; tone: Tone; onPress: () => void };

/** Round gradient icon tiles with labels. One colour = one function (see features/README palette mapping). */
export function ShortcutGrid({ items, cols = 4 }: { items: ShortcutItem[]; cols?: 3 | 4 }) {
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', rowGap: space.lg }}>
      {items.map((it) => (
        <PressableScale key={it.label} onPress={it.onPress} haptic accessibilityLabel={it.label}
          style={{ width: `${100 / cols}%`, alignItems: 'center', gap: space.sm, minHeight: 44 }}>
          <IconTile icon={it.icon} tone={it.tone} size={56} round />
          <Text variant="caption" color={palette.ink700} align="center" numberOfLines={2}>{it.label}</Text>
        </PressableScale>
      ))}
    </View>
  );
}
