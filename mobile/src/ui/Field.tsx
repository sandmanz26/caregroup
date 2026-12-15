import { useState, type ComponentProps } from 'react';
import { TextInput, View, type TextInputProps } from 'react-native';
import { ChevronDown, Check } from 'lucide-react-native';
import { Text } from './Text';
import { Sheet } from './Sheet';
import { PressableScale } from './Pressable';
import { colors, fonts, palette, radius, space } from './theme';
import { useFontScale } from './FontScale';

type FieldShellProps = { label?: string; hint?: string; error?: string | null; children: React.ReactNode };

function FieldShell({ label, hint, error, children }: FieldShellProps) {
  return (
    <View style={{ gap: 6 }}>
      {label ? <Text variant="subhead" color={colors.textSecondary}>{label}</Text> : null}
      {children}
      {error ? <Text variant="footnote" color={colors.danger}>{error}</Text> : hint ? <Text variant="footnote" color={colors.textTertiary}>{hint}</Text> : null}
    </View>
  );
}

export type TextFieldProps = TextInputProps & { label?: string; hint?: string; error?: string | null; ref?: ComponentProps<typeof TextInput>['ref'] };

/** Default input length limits (overridable with `maxLength`): short single-line fields vs. free text. */
export const MAX_LENGTH = { line: 200, multiline: 1000 } as const;

/** Text input: 16pt type (no iOS zoom), 50pt tall, clear focus ring, bounded length. */
export function TextField({ label, hint, error, multiline, editable = true, maxLength, style, ref, ...rest }: TextFieldProps) {
  const [focused, setFocused] = useState(false);
  const scale = useFontScale();
  return (
    <FieldShell label={label} hint={hint} error={error}>
      <TextInput
        ref={ref}
        editable={editable}
        multiline={multiline}
        maxLength={maxLength ?? (multiline ? MAX_LENGTH.multiline : MAX_LENGTH.line)}
        placeholderTextColor={colors.textDisabled}
        accessibilityLabel={label}
        onFocus={(e) => { setFocused(true); rest.onFocus?.(e); }}
        onBlur={(e) => { setFocused(false); rest.onBlur?.(e); }}
        style={[{
          minHeight: multiline ? 96 : 50, paddingHorizontal: 14, paddingVertical: multiline ? 12 : 0, textAlignVertical: multiline ? 'top' : 'center',
          borderRadius: radius.sm + 2, borderWidth: 1.5, borderColor: error ? palette.red500 : focused ? palette.blue500 : colors.border,
          backgroundColor: editable ? colors.surface : colors.separator, color: editable ? colors.text : colors.textSecondary,
          fontFamily: fonts.medium, fontSize: 16 * scale,
        }, style]}
        {...rest}
      />
    </FieldShell>
  );
}

export type Option<T extends string = string> = { value: T; label: string; group?: string; description?: string };

/**
 * Native-feeling select: a field that opens a sheet with the options (grouped when `group` is set).
 * Generic over the option value so `onChange` receives the narrowed type. `value` may be '' while
 * nothing is chosen yet (the placeholder shows).
 */
export function SelectField<T extends string>({ label, hint, error, value, placeholder = 'Pilih…', options, onChange, sheetTitle }: {
  label?: string; hint?: string; error?: string | null; value: T | ''; placeholder?: string; options: readonly Option<T>[]; onChange: (v: T) => void; sheetTitle?: string;
}) {
  const [open, setOpen] = useState(false);
  const current = options.find((o) => o.value === value);
  const groups = [...new Set(options.map((o) => o.group ?? ''))];
  return (
    <FieldShell label={label} hint={hint} error={error}>
      <PressableScale pressScale={0.99} onPress={() => setOpen(true)} accessibilityLabel={`${label ?? 'Pilihan'}: ${current?.label ?? placeholder}`}
        style={{ minHeight: 50, borderRadius: radius.sm + 2, borderWidth: 1.5, borderColor: error ? palette.red500 : colors.border, backgroundColor: colors.surface, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
        <Text variant="body" color={current ? colors.text : colors.textDisabled} style={{ flex: 1 }} numberOfLines={1}>{current?.label ?? placeholder}</Text>
        <ChevronDown size={18} color={colors.textTertiary} />
      </PressableScale>
      <Sheet visible={open} onClose={() => setOpen(false)} title={sheetTitle ?? label ?? 'Pilih'}>
        {groups.map((g) => (
          <View key={g || 'all'} style={{ gap: 4 }}>
            {g ? <Text variant="overline" color={colors.textSecondary} style={{ marginTop: space.sm }}>{g}</Text> : null}
            {options.filter((o) => (o.group ?? '') === g).map((o) => {
              const selected = o.value === value;
              return (
                <PressableScale key={o.value} pressScale={0.99} onPress={() => { onChange(o.value); setOpen(false); }} accessibilityState={{ selected }}
                  style={{ minHeight: 50, flexDirection: 'row', alignItems: 'center', gap: space.md, paddingHorizontal: 14, paddingVertical: 10, borderRadius: radius.md, backgroundColor: selected ? palette.blue50 : colors.surfaceMuted }}>
                  <View style={{ flex: 1 }}>
                    <Text variant="bodyStrong" color={selected ? palette.blue600 : colors.text}>{o.label}</Text>
                    {o.description ? <Text variant="footnote" color={colors.textSecondary}>{o.description}</Text> : null}
                  </View>
                  {selected ? <Check size={20} color={palette.blue600} /> : null}
                </PressableScale>
              );
            })}
          </View>
        ))}
      </Sheet>
    </FieldShell>
  );
}
