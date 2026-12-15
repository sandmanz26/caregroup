import { View, type ViewProps, type ViewStyle } from 'react-native';
import { colors, radius, shadow, space } from './theme';
import { Text } from './Text';

export function Card({ style, padded = true, ...rest }: ViewProps & { padded?: boolean }) {
  return <View style={[{ backgroundColor: colors.surface, borderRadius: radius.lg, padding: padded ? space.lg : 0 }, shadow.card, style]} {...rest} />;
}

/** iOS-style grouped section: small header above a card. */
export function Section({ title, action, children, style }: { title?: string; action?: React.ReactNode; children: React.ReactNode; style?: ViewStyle }) {
  return (
    <View style={style}>
      {title ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: space.xs, marginBottom: space.sm }}>
          <Text variant="overline" color={colors.textSecondary} accessibilityRole="header">{title}</Text>
          {action}
        </View>
      ) : null}
      {children}
    </View>
  );
}

export function Divider({ inset = 0 }: { inset?: number }) {
  return <View style={{ height: 1, backgroundColor: colors.separator, marginLeft: inset }} />;
}
