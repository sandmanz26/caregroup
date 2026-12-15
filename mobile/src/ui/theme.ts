/**
 * Shema design tokens — logo palette, 60/30/10.
 *  60% cool neutral surfaces · 30% navy (logo wordmark) for text · 10% logo colours,
 *  each colour carrying exactly one meaning across the app:
 *    blue = primary action & Care Group · green = Temu Firman & success · orange = streak & Presensi
 *    red = Pelayanan & destructive · purple = leadership (Admin/Leader/Coach) · teal = schedule & info
 */
import { Platform, type TextStyle, type ViewStyle } from 'react-native';

export const palette = {
  navy950: '#061233',
  navy900: '#0A1B40',
  ink800: '#1B2A4A',
  ink700: '#33425F',
  ink600: '#46536E',
  ink500: '#5B6985',
  ink400: '#7A87A1',
  ink300: '#B3BCCF',
  ink200: '#E2E7F0',
  ink100: '#EDF1F7',
  ink50: '#F4F7FB',
  white: '#FFFFFF',

  blue50: '#EAF3FD', blue100: '#D2E6FA', blue500: '#0A74D9', blue600: '#075FB6', blue700: '#054A91',
  green50: '#EBF6E5', green100: '#D3EBC8', green500: '#2F9E0B', green600: '#237E08',
  orange50: '#FFF4E0', orange100: '#FFE4B3', orange500: '#F59B0A', orange600: '#9A5C00',
  red50: '#FDEBE7', red100: '#FACFC7', red500: '#E23B24', red600: '#B52B18',
  purple50: '#F4E9FB', purple100: '#E5CEF6', purple500: '#7F23C6', purple600: '#661BA1',
  teal50: '#E3F6F5', teal100: '#BFEAE8', teal500: '#0AA39F', teal600: '#08807D',
  magenta500: '#A91F8F', amber500: '#E6A100',
  coklat: '#8A5A36', coklat50: '#F1E4D5',
} as const;

export const colors = {
  bg: palette.ink50,
  surface: palette.white,
  surfaceMuted: '#F9FBFD',
  border: palette.ink200,
  separator: palette.ink100,
  text: palette.navy900,
  textSecondary: palette.ink500,
  textTertiary: palette.ink400,
  textDisabled: palette.ink300,
  primary: palette.blue500,
  primaryPressed: palette.blue600,
  link: palette.blue600,
  success: palette.green600,
  danger: palette.red600,
  overlay: 'rgba(6,18,51,0.45)',
  /** Text/icons placed on a filled primary/danger/dark surface. */
  onPrimary: palette.white,
  /** Hairline around white badges that overlap a coloured surface. */
  onPrimaryBorder: palette.white,
} as const;

/** Translucent surfaces for content over the hero gradient. */
export const glass = {
  fill: 'rgba(255,255,255,0.18)',
  border: 'rgba(255,255,255,0.32)',
  divider: 'rgba(255,255,255,0.22)',
  textMuted: 'rgba(255,255,255,0.8)',
  /** Orange "streak" chip over the hero. */
  warmFill: 'rgba(245,155,10,0.32)',
  warmBorder: 'rgba(255,210,120,0.7)',
} as const;

/** Primary button gradient (top to bottom of the filled button). */
export const primaryGradient: [string, string] = ['#1584EA', '#0A68CC'];

/** Tone = one logo colour and its tints. Used by Badge, IconTile, Avatar, journey cards. */
export type Tone = 'blue' | 'green' | 'orange' | 'red' | 'purple' | 'teal' | 'magenta' | 'amber' | 'navy' | 'slate' | 'ink' | 'coklat';

export const tones: Record<Tone, { fg: string; bg: string; gradient: [string, string] }> = {
  blue: { fg: palette.blue600, bg: palette.blue50, gradient: ['#3B9BEF', '#0A62C4'] },
  green: { fg: palette.green600, bg: palette.green50, gradient: ['#62C23A', '#2A8F0A'] },
  orange: { fg: palette.orange600, bg: palette.orange50, gradient: ['#FFB432', '#EE8800'] },
  red: { fg: palette.red600, bg: palette.red50, gradient: ['#F2644E', '#C42E18'] },
  purple: { fg: palette.purple600, bg: palette.purple50, gradient: ['#A64FE2', '#6A1FB4'] },
  teal: { fg: palette.teal600, bg: palette.teal50, gradient: ['#2FC8C2', '#0A8A86'] },
  magenta: { fg: '#92207A', bg: '#F8E6F4', gradient: ['#C84CB0', '#92207A'] },
  amber: { fg: '#8A6100', bg: '#FFF6D6', gradient: ['#F2BC1E', '#D58E00'] },
  navy: { fg: palette.navy900, bg: palette.ink100, gradient: ['#37508A', '#0A1B40'] },
  slate: { fg: palette.ink600, bg: palette.ink100, gradient: ['#8190AD', '#4B5B7C'] },
  ink: { fg: palette.ink600, bg: palette.ink100, gradient: ['#8190AD', '#4B5B7C'] },
  coklat: { fg: palette.coklat, bg: palette.coklat50, gradient: ['#B07A4F', '#8A5A36'] },
};

export const heroGradient: [string, string, string] = ['#0A2766', '#0A55BD', '#1D84E5'];
export const ribbon: [string, string, string, string] = ['#FBCA03', '#8BC12F', '#24B08C', '#0180D0'];

export const space = { xxs: 2, xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 24, xxxl: 32 } as const;
export const radius = { sm: 10, md: 14, lg: 20, xl: 28, pill: 999 } as const;
/** Minimum touch target (Apple HIG 44pt / Material 48dp). */
export const HIT = 44;

export const fonts = {
  regular: 'PlusJakartaSans_400Regular',
  medium: 'PlusJakartaSans_500Medium',
  semibold: 'PlusJakartaSans_600SemiBold',
  bold: 'PlusJakartaSans_700Bold',
  extrabold: 'PlusJakartaSans_800ExtraBold',
  serifItalic: Platform.select({ ios: 'Georgia-Italic', default: 'serif' }) as string,
} as const;

export type TextVariant =
  | 'largeTitle' | 'title' | 'title2' | 'headline' | 'body' | 'bodyStrong' | 'callout' | 'subhead' | 'footnote' | 'caption' | 'overline' | 'scripture';

export const typography: Record<TextVariant, TextStyle> = {
  largeTitle: { fontFamily: fonts.extrabold, fontSize: 30, lineHeight: 36, letterSpacing: -0.6 },
  title: { fontFamily: fonts.extrabold, fontSize: 24, lineHeight: 30, letterSpacing: -0.4 },
  title2: { fontFamily: fonts.bold, fontSize: 19, lineHeight: 25, letterSpacing: -0.2 },
  headline: { fontFamily: fonts.bold, fontSize: 16, lineHeight: 22 },
  body: { fontFamily: fonts.medium, fontSize: 15, lineHeight: 23 },
  bodyStrong: { fontFamily: fonts.bold, fontSize: 15, lineHeight: 22 },
  callout: { fontFamily: fonts.medium, fontSize: 14, lineHeight: 20 },
  subhead: { fontFamily: fonts.semibold, fontSize: 13, lineHeight: 18 },
  footnote: { fontFamily: fonts.medium, fontSize: 12, lineHeight: 17 },
  caption: { fontFamily: fonts.semibold, fontSize: 11, lineHeight: 14 },
  overline: { fontFamily: fonts.extrabold, fontSize: 11.5, lineHeight: 15, letterSpacing: 0.9, textTransform: 'uppercase' },
  scripture: { fontFamily: fonts.serifItalic, fontSize: 17, lineHeight: 26 },
};

export const shadow = {
  card: Platform.select<ViewStyle>({
    ios: { shadowColor: '#0A1B40', shadowOpacity: 0.07, shadowRadius: 14, shadowOffset: { width: 0, height: 4 } },
    default: { elevation: 1.5 },
  }),
  raised: Platform.select<ViewStyle>({
    ios: { shadowColor: '#0A1B40', shadowOpacity: 0.16, shadowRadius: 22, shadowOffset: { width: 0, height: 10 } },
    default: { elevation: 6 },
  }),
  primary: Platform.select<ViewStyle>({
    ios: { shadowColor: '#0A74D9', shadowOpacity: 0.35, shadowRadius: 12, shadowOffset: { width: 0, height: 6 } },
    default: { elevation: 3 },
  }),
} as const;

export const motion = { fast: 140, base: 240 } as const;
