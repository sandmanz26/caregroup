import { Platform, RefreshControl, ScrollView, View, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Text } from './Text';
import { colors, space } from './theme';

/**
 * `behavior` for KeyboardAvoidingView around forms. Android is edge-to-edge (the window no longer
 * resizes for the keyboard), so it needs 'padding' as well; iOS screens additionally rely on
 * `automaticallyAdjustKeyboardInsets` in the ScrollView.
 */
export const KEYBOARD_BEHAVIOR = 'padding' as const;

type ScreenProps = {
  title?: string;
  overline?: string;
  subtitle?: string;
  headerRight?: React.ReactNode;
  children: React.ReactNode;
  /** Set when the navigator already draws a header (stack screens) so we don't add top inset twice. */
  hasNavHeader?: boolean;
  contentStyle?: ViewStyle;
  onRefresh?: () => void;
  refreshing?: boolean;
  scrollRef?: React.ComponentProps<typeof ScrollView>['ref'];
  edgeToEdgeTop?: boolean;
  /** Extra ScrollView props (onScroll, onLayout, …) for screens that need scroll tracking. */
  scrollProps?: Omit<React.ComponentProps<typeof ScrollView>, 'children' | 'contentContainerStyle' | 'style'>;
};

type TitleProps = Pick<ScreenProps, 'title' | 'overline' | 'subtitle' | 'headerRight'>;

/** The large title block of a screen (overline, title, subtitle, optional right accessory). */
export function ScreenTitle({ title, overline, subtitle, headerRight }: TitleProps) {
  if (!title) return null;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: space.md, paddingHorizontal: space.xxs }}>
      <View style={{ flex: 1 }}>
        {overline ? <Text variant="overline" color={colors.link} style={{ marginBottom: 2 }}>{overline}</Text> : null}
        <Text variant="largeTitle" accessibilityRole="header">{title}</Text>
        {subtitle ? <Text variant="callout" color={colors.textSecondary} style={{ marginTop: 4 }}>{subtitle}</Text> : null}
      </View>
      {headerRight}
    </View>
  );
}

/** Content padding shared by `Screen` and screens that render their own virtualized list. */
export function useScreenContentStyle({ hasNavHeader, edgeToEdgeTop }: { hasNavHeader?: boolean; edgeToEdgeTop?: boolean } = {}): ViewStyle {
  const insets = useSafeAreaInsets();
  return {
    paddingTop: edgeToEdgeTop ? 0 : hasNavHeader ? space.sm : Platform.OS === 'ios' ? space.md : insets.top + space.md,
    paddingBottom: space.xxxl + (Platform.OS === 'ios' ? 0 : insets.bottom),
    paddingHorizontal: space.lg,
    gap: space.lg,
  };
}

/** Standard scrolling screen: safe-area aware, iOS large title, 16pt gutters, clears the tab bar. */
export function Screen({ title, overline, subtitle, headerRight, children, hasNavHeader, contentStyle, onRefresh, refreshing = false, scrollRef, edgeToEdgeTop, scrollProps }: ScreenProps) {
  const baseContentStyle = useScreenContentStyle({ hasNavHeader, edgeToEdgeTop });
  return (
    <ScrollView
      ref={scrollRef}
      style={{ flex: 1, backgroundColor: colors.bg }}
      // Native tabs/headers: let iOS inset content under translucent bars automatically.
      contentInsetAdjustmentBehavior="automatic"
      keyboardShouldPersistTaps="handled"
      automaticallyAdjustKeyboardInsets
      keyboardDismissMode="interactive"
      {...scrollProps}
      refreshControl={onRefresh ? <RefreshControl refreshing={refreshing} onRefresh={onRefresh} /> : undefined}
      contentContainerStyle={[baseContentStyle, contentStyle]}
    >
      <ScreenTitle title={title} overline={overline} subtitle={subtitle} headerRight={headerRight} />
      {children}
    </ScrollView>
  );
}
