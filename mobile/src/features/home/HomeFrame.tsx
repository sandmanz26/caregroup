import { type LayoutChangeEvent, ScrollView, type ScrollViewInstance, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, space } from '@/ui';
import { HERO_OVERLAP, HomeHeader } from './HomeHeader';

type Props = {
  streak?: number | null;
  streakDetail?: string;
  children: React.ReactNode;
  scrollRef?: React.RefObject<ScrollViewInstance | null>;
  onBodyLayout?: (e: LayoutChangeEvent) => void;
};

/**
 * Home layout: hero header edge-to-edge under the status bar, body cards overlapping its lower edge.
 * Uses its own ScrollView (not `Screen`) because `Screen` sets `contentInsetAdjustmentBehavior="automatic"`,
 * which would push the hero below the status bar on iOS.
 */
export function HomeFrame({ streak, streakDetail, children, scrollRef, onBodyLayout }: Props) {
  const insets = useSafeAreaInsets();
  return (
    <ScrollView
      ref={scrollRef}
      style={{ flex: 1, backgroundColor: colors.bg }}
      contentInsetAdjustmentBehavior="never"
      showsVerticalScrollIndicator={false}
      contentContainerStyle={{ paddingBottom: space.xxxl + insets.bottom }}
    >
      <HomeHeader streak={streak} streakDetail={streakDetail} />
      <View onLayout={onBodyLayout} style={{ marginTop: -HERO_OVERLAP, paddingHorizontal: space.lg, gap: space.lg }}>
        {children}
      </View>
    </ScrollView>
  );
}
