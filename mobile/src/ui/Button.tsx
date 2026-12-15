import { ActivityIndicator, View, type ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import type { LucideIcon } from 'lucide-react-native';
import { PressableScale } from './Pressable';
import { Text } from './Text';
import { colors, glass as glassTokens, palette, primaryGradient, radius, shadow, tones } from './theme';

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'success';
type Size = 'md' | 'sm';

export type ButtonProps = {
  label: string;
  onPress?: () => void;
  variant?: Variant;
  size?: Size;
  icon?: LucideIcon;
  disabled?: boolean;
  loading?: boolean;
  block?: boolean;
  style?: ViewStyle;
  accessibilityHint?: string;
};

export function Button({ label, onPress, variant = 'primary', size = 'md', icon: Icon, disabled, loading, block, style, accessibilityHint }: ButtonProps) {
  const h = size === 'md' ? 50 : 38;
  const fg =
    variant === 'primary' || variant === 'danger' ? colors.onPrimary
      : variant === 'success' ? palette.green600
        : variant === 'ghost' ? colors.link : colors.text;
  const content = (
    <View style={{ height: h, paddingHorizontal: size === 'md' ? 20 : 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
      {loading ? <ActivityIndicator color={fg} /> : Icon ? <Icon size={size === 'md' ? 18 : 16} color={fg} strokeWidth={2.3} /> : null}
      <Text variant={size === 'md' ? 'bodyStrong' : 'subhead'} color={fg} numberOfLines={1}>{label}</Text>
    </View>
  );
  const base: ViewStyle = { borderRadius: size === 'md' ? radius.md : radius.sm + 1, overflow: 'hidden', alignSelf: block ? 'stretch' : 'flex-start', opacity: disabled ? 0.45 : 1 };
  return (
    <PressableScale
      onPress={disabled || loading ? undefined : onPress}
      disabled={disabled || loading}
      haptic
      accessibilityLabel={label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: !!disabled, busy: !!loading }}
      style={[base, variant === 'primary' && !disabled ? shadow.primary : null, style]}
    >
      {variant === 'primary' || variant === 'danger' ? (
        <LinearGradient colors={variant === 'primary' ? primaryGradient : tones.red.gradient} style={{ borderRadius: base.borderRadius }}>{content}</LinearGradient>
      ) : (
        <View style={{
          backgroundColor: variant === 'secondary' ? colors.surface : variant === 'success' ? palette.green50 : 'transparent',
          borderWidth: variant === 'secondary' ? 1.5 : 0, borderColor: colors.border, borderRadius: base.borderRadius,
        }}>{content}</View>
      )}
    </PressableScale>
  );
}

/** Round icon-only button (≥44pt hit area). */
export function IconButton({ icon: Icon, onPress, label, tone = 'default', size = 44 }: { icon: LucideIcon; onPress?: () => void; label: string; tone?: 'default' | 'glass'; size?: number }) {
  const isGlass = tone === 'glass';
  return (
    <PressableScale
      onPress={onPress}
      accessibilityLabel={label}
      hitSlop={Math.max(0, (44 - size) / 2)}
      style={{ width: size, height: size, borderRadius: size / 2, alignItems: 'center', justifyContent: 'center',
        backgroundColor: isGlass ? glassTokens.fill : colors.surface, borderWidth: 1, borderColor: isGlass ? glassTokens.border : colors.border }}
    >
      <Icon size={20} color={isGlass ? colors.onPrimary : colors.text} strokeWidth={2} />
    </PressableScale>
  );
}
