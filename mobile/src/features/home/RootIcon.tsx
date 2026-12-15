import Svg, { Path } from 'react-native-svg';
import { colors } from '@/ui';

/** The Shema "root" glyph (streak). Port of RootIcon in hifi/src/components/icons.jsx. */
export function RootIcon({ size = 18, color = colors.onPrimary }: { size?: number; color?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Path d="M12 12V6" />
      <Path d="M12 8c0-3 2-5 6-5 0 4-2 6-6 5z" />
      <Path d="M12 9.5c0-2-1.5-3.5-4.5-3.5C7.5 9 9 10.5 12 9.5z" />
      <Path d="M12 12c0 3-2 4.5-5 5.5" />
      <Path d="M12 12c0 3 2 4.5 5 5.5" />
      <Path d="M12 12v9" />
      <Path d="M7 17.5 5 20M17 17.5l2 2.5" />
    </Svg>
  );
}
