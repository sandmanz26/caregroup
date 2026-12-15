import { View } from 'react-native';
import { Image as ImageIcon } from 'lucide-react-native';
import { Text, colors, palette, radius, space } from '@/ui';

/** Photo placeholder tile (announcement gallery, CG activity). */
export function PhotoPlaceholder({ caption, footer, width, height }: { caption: string; footer?: string; width: number; height: number }) {
  return (
    <View accessible accessibilityLabel={`Foto: ${caption}`}
      style={{ width, height, borderRadius: radius.md, backgroundColor: palette.ink200, alignItems: 'center', justifyContent: 'center', gap: space.sm, paddingHorizontal: space.md }}>
      <ImageIcon size={26} color={colors.textSecondary} />
      <Text variant="footnote" color={colors.textSecondary} align="center">{caption}</Text>
      {footer ? <Text variant="caption" color={colors.textTertiary}>{footer}</Text> : null}
    </View>
  );
}
