import type { LucideIcon } from 'lucide-react-native';
import { View, type ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { colors, tones, type Tone } from './theme';

export type { LucideIcon };

/** Coloured icon tile: `solid` uses the tone gradient with a white glyph; otherwise a soft tint. */
export function IconTile({
  icon: Icon, tone = 'blue', size = 44, round = false, solid = true, style,
}: { icon: LucideIcon; tone?: Tone; size?: number; round?: boolean; solid?: boolean; style?: ViewStyle }) {
  const t = tones[tone];
  const r = round ? size / 2 : size * 0.32;
  const glyph = Math.round(size * 0.46);
  if (!solid) {
    return (
      <View style={[{ width: size, height: size, borderRadius: r, backgroundColor: t.bg, alignItems: 'center', justifyContent: 'center' }, style]}>
        <Icon size={glyph} color={t.fg} strokeWidth={2} />
      </View>
    );
  }
  return (
    <LinearGradient colors={t.gradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[{ width: size, height: size, borderRadius: r, alignItems: 'center', justifyContent: 'center' }, style]}>
      <Icon size={glyph} color={colors.onPrimary} strokeWidth={2} />
    </LinearGradient>
  );
}
