import { View } from 'react-native';
import { colors, Text } from '@/ui';

export function StatTile({ value, label }: { value: string | number; label: string }) {
  return (
    <View style={{ flex: 1, alignItems: 'center', gap: 2 }} accessible accessibilityLabel={`${label}: ${value}`}>
      <Text variant="title">{value}</Text>
      <Text variant="footnote" color={colors.textTertiary} align="center">{label}</Text>
    </View>
  );
}
