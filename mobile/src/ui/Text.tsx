import { Text as RNText, type TextProps as RNTextProps, type TextStyle } from 'react-native';
import { colors, typography, type TextVariant } from './theme';
import { useFontScale } from './FontScale';

export type TextProps = RNTextProps & {
  variant?: TextVariant;
  color?: string;
  align?: TextStyle['textAlign'];
  weight?: TextStyle['fontFamily'];
};

/** All copy goes through this so typography and the user's font scale stay consistent. */
export function Text({ variant = 'body', color, align, weight, style, maxFontSizeMultiplier = 1.6, ...rest }: TextProps) {
  const scale = useFontScale();
  const base = typography[variant];
  const fontSize = (base.fontSize ?? 15) * scale;
  const lineHeight = base.lineHeight ? base.lineHeight * scale : undefined;
  return (
    <RNText
      maxFontSizeMultiplier={maxFontSizeMultiplier}
      style={[base, { fontSize, lineHeight, color: color ?? colors.text, textAlign: align }, weight ? { fontFamily: weight } : null, style]}
      {...rest}
    />
  );
}
