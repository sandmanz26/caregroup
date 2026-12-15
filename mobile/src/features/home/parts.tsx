import { Pressable, View } from 'react-native';
import { ChevronRight } from 'lucide-react-native';
import { Text, colors, space } from '@/ui';

/** In-card section title (overline) with an optional trailing action. */
export function CardTitle({ title, action }: { title: string; action?: React.ReactNode }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 24, marginBottom: space.md }}>
      <Text variant="overline" color={colors.textSecondary} accessibilityRole="header" style={{ flexShrink: 1 }}>{title}</Text>
      {action}
    </View>
  );
}

/** Small "Label ›" link used in card headers. 44pt tall hit area without growing the layout. */
export function LinkAction({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="link" accessibilityLabel={label} hitSlop={{ top: 12, bottom: 12, left: 8, right: 8 }}
      style={{ flexDirection: 'row', alignItems: 'center', gap: 2 }}>
      <Text variant="subhead" color={colors.link}>{label}</Text>
      <ChevronRight size={14} color={colors.link} />
    </Pressable>
  );
}
