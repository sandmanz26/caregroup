import { LinearGradient } from 'expo-linear-gradient';
import { colors, tones, type Tone, fonts } from './theme';
import { Text } from './Text';

const AVATAR_TONES: Tone[] = ['blue', 'green', 'orange', 'red', 'purple', 'teal'];

/** Stable colour per person, derived from initials (same rule as the web hi-fi). */
export function toneFor(initials: string): Tone {
  const seed = [...initials].reduce((n, ch) => n + ch.charCodeAt(0), 0);
  return AVATAR_TONES[seed % AVATAR_TONES.length] ?? 'blue';
}

const SIZES = { xs: 26, sm: 34, md: 42, lg: 64, xl: 84 } as const;

export function Avatar({ initials, size = 'md' }: { initials: string; size?: keyof typeof SIZES }) {
  const d = SIZES[size];
  return (
    <LinearGradient
      colors={tones[toneFor(initials)].gradient}
      start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
      style={{ width: d, height: d, borderRadius: d * 0.34, alignItems: 'center', justifyContent: 'center' }}
      accessibilityElementsHidden importantForAccessibility="no-hide-descendants"
    >
      <Text style={{ fontFamily: fonts.extrabold, fontSize: d * 0.34, lineHeight: d * 0.42, color: colors.onPrimary }} maxFontSizeMultiplier={1}>
        {initials}
      </Text>
    </LinearGradient>
  );
}
