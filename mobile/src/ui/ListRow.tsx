import { View, type ViewStyle } from 'react-native';
import { ChevronRight } from 'lucide-react-native';
import { PressableScale } from './Pressable';
import { Text } from './Text';
import { colors, space, HIT } from './theme';

export type ListRowProps = {
  title: string;
  subtitle?: string;
  meta?: string;
  leading?: React.ReactNode;
  trailing?: React.ReactNode;
  onPress?: () => void;
  chevron?: boolean;
  numberOfLines?: number;
  style?: ViewStyle;
  accessibilityHint?: string;
};

/** The workhorse list row: leading visual, title/subtitle, trailing accessory, optional chevron. */
export function ListRow({ title, subtitle, meta, leading, trailing, onPress, chevron, numberOfLines = 2, style, accessibilityHint }: ListRowProps) {
  const body = (
    <View style={[{ flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: HIT + 8, paddingVertical: space.md }, style]}>
      {leading}
      <View style={{ flex: 1, minWidth: 0 }}>
        {meta ? <Text variant="caption" color={colors.link}>{meta}</Text> : null}
        <Text variant="bodyStrong" numberOfLines={numberOfLines}>{title}</Text>
        {subtitle ? <Text variant="footnote" color={colors.textSecondary} numberOfLines={numberOfLines} style={{ marginTop: 2 }}>{subtitle}</Text> : null}
      </View>
      {trailing}
      {chevron || (onPress && chevron !== false) ? <ChevronRight size={18} color={colors.textDisabled} /> : null}
    </View>
  );
  if (!onPress) return body;
  return (
    <PressableScale onPress={onPress} pressScale={0.985} accessibilityLabel={subtitle ? `${title}. ${subtitle}` : title} accessibilityHint={accessibilityHint}>
      {body}
    </PressableScale>
  );
}

/** Renders children with separators between them (for lists inside a Card). */
export function List({ children }: { children: React.ReactNode[] | React.ReactNode }) {
  const items = (Array.isArray(children) ? children : [children]).filter(Boolean);
  return (
    <View>
      {items.map((c, i) => (
        <View key={i} style={i > 0 ? { borderTopWidth: 1, borderTopColor: colors.separator } : null}>{c}</View>
      ))}
    </View>
  );
}
