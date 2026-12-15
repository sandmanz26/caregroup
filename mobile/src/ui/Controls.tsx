import { ScrollView, View } from 'react-native';
import { Check, CircleCheckBig, CircleAlert } from 'lucide-react-native';
import { PressableScale } from './Pressable';
import { Text } from './Text';
import { colors, palette, radius, space, tones, type Tone } from './theme';

/** Horizontally scrolling chip tabs (admin panels, filters). Edge-to-edge inside a 16pt screen gutter. */
export function ChipTabs<T extends string>({ items, value, onChange, counts }: {
  items: { value: T; label: string }[]; value: T; onChange: (v: T) => void; counts?: Partial<Record<T, number>>;
}) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -space.lg }} contentContainerStyle={{ paddingHorizontal: space.lg, gap: space.sm }} accessibilityRole="tablist">
      {items.map((it) => {
        const active = it.value === value;
        const n = counts?.[it.value] ?? 0;
        return (
          <PressableScale key={it.value} onPress={() => onChange(it.value)} haptic accessibilityRole="tab" accessibilityState={{ selected: active }}
            style={{ height: 38, paddingHorizontal: 15, borderRadius: radius.pill, flexDirection: 'row', alignItems: 'center', gap: 6,
              backgroundColor: active ? palette.navy900 : colors.surface, borderWidth: 1, borderColor: active ? palette.navy900 : colors.border }}>
            <Text variant="subhead" color={active ? colors.onPrimary : colors.textSecondary}>{it.label}</Text>
            {n > 0 ? (
              <View style={{ minWidth: 18, height: 18, paddingHorizontal: 5, borderRadius: 9, backgroundColor: active ? colors.onPrimary : palette.blue500, alignItems: 'center', justifyContent: 'center' }}>
                <Text variant="caption" color={active ? palette.navy900 : colors.onPrimary} maxFontSizeMultiplier={1}>{n}</Text>
              </View>
            ) : null}
          </PressableScale>
        );
      })}
    </ScrollView>
  );
}

/** Segmented control (e.g. font size). */
export function Segmented<T extends string | number>({ items, value, onChange }: { items: { value: T; label: string }[]; value: T; onChange: (v: T) => void }) {
  return (
    <View style={{ flexDirection: 'row', backgroundColor: colors.separator, borderRadius: radius.md, padding: 4, gap: 2 }} accessibilityRole="radiogroup">
      {items.map((it) => {
        const active = it.value === value;
        return (
          <PressableScale key={String(it.value)} onPress={() => onChange(it.value)} haptic accessibilityRole="radio" accessibilityState={{ checked: active }}
            style={{ flex: 1, minHeight: 40, borderRadius: radius.sm, alignItems: 'center', justifyContent: 'center', backgroundColor: active ? palette.blue500 : 'transparent' }}>
            <Text variant="subhead" color={active ? colors.onPrimary : colors.textSecondary} numberOfLines={1}>{it.label}</Text>
          </PressableScale>
        );
      })}
    </View>
  );
}

/** Radio card for single choice with description (Ajukan Pelayanan). */
export function RadioCard({ title, description, selected, onPress }: { title: string; description?: string; selected: boolean; onPress: () => void }) {
  return (
    <PressableScale onPress={onPress} pressScale={0.99} accessibilityRole="radio" accessibilityState={{ checked: selected }}
      style={{ flexDirection: 'row', gap: space.md, padding: 14, borderRadius: radius.md, borderWidth: 1.5, borderColor: selected ? palette.blue500 : colors.border, backgroundColor: selected ? palette.blue50 : colors.surface }}>
      <View style={{ width: 22, height: 22, borderRadius: 11, borderWidth: 2, borderColor: selected ? palette.blue500 : colors.textDisabled, alignItems: 'center', justifyContent: 'center', marginTop: 1 }}>
        {selected ? <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: palette.blue500 }} /> : null}
      </View>
      <View style={{ flex: 1 }}>
        <Text variant="bodyStrong">{title}</Text>
        {description ? <Text variant="footnote" color={colors.textSecondary} style={{ marginTop: 2 }}>{description}</Text> : null}
      </View>
    </PressableScale>
  );
}

export function ProgressBar({ value, tone = 'blue', height = 6 }: { value: number; tone?: Tone; height?: number }) {
  const pct = Math.max(0, Math.min(100, value));
  return (
    <View style={{ height, borderRadius: height, backgroundColor: colors.separator, overflow: 'hidden' }} accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: 100, now: Math.round(pct) }}>
      <View style={{ width: `${pct}%`, height: '100%', borderRadius: height, backgroundColor: tones[tone].gradient[1] }} />
    </View>
  );
}

/** Horizontal step indicator (journey stages, role progression). */
export function Stepper({ steps, current }: { steps: string[]; current: number }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 4 }}>
      {steps.map((label, i) => {
        const done = i < current;
        const active = i === current;
        return (
          <View key={label} style={{ width: 78, alignItems: 'center', gap: 6 }} accessible accessibilityLabel={`${label}${done ? ', selesai' : active ? ', tahap saat ini' : ''}`}>
            <View style={{ width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center',
              backgroundColor: done ? palette.green500 : active ? palette.blue500 : colors.separator, borderWidth: active ? 4 : 0, borderColor: palette.blue100 }}>
              {done ? <Check size={14} color={colors.onPrimary} strokeWidth={3} /> : <Text variant="caption" color={active ? colors.onPrimary : colors.textTertiary}>{i + 1}</Text>}
            </View>
            <Text variant="caption" align="center" color={active ? colors.text : colors.textTertiary} numberOfLines={2} weight={active ? undefined : undefined}>{label}</Text>
          </View>
        );
      })}
    </ScrollView>
  );
}

export function EmptyState({ title, body }: { title: string; body?: string }) {
  return (
    <View style={{ borderWidth: 1.5, borderStyle: 'dashed', borderColor: colors.textDisabled, borderRadius: radius.lg, padding: space.xxl, alignItems: 'center', gap: 4 }}>
      <Text variant="bodyStrong" color={colors.textSecondary} align="center">{title}</Text>
      {body ? <Text variant="footnote" color={colors.textTertiary} align="center">{body}</Text> : null}
    </View>
  );
}

/** Inline result message under a form (success or error). Announced to screen readers. */
export function Notice({ kind, text }: { kind: 'success' | 'error'; text: string }) {
  const ok = kind === 'success';
  const Icon = ok ? CircleCheckBig : CircleAlert;
  return (
    <View accessibilityLiveRegion="polite" accessibilityRole="alert" style={{ flexDirection: 'row', gap: space.sm, alignItems: 'flex-start', padding: space.md, borderRadius: radius.md, backgroundColor: ok ? palette.green50 : palette.red50 }}>
      <Icon size={17} color={ok ? palette.green600 : palette.red600} style={{ marginTop: 2 }} />
      <Text variant="callout" selectable color={ok ? palette.green600 : palette.red600} style={{ flex: 1 }}>{text}</Text>
    </View>
  );
}
