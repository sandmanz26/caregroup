import { useState, type ReactNode } from 'react';
import { View } from 'react-native';
import { ChevronDown, ChevronUp } from 'lucide-react-native';
import { colors, PressableScale, space } from '@/ui';

interface DisclosureProps {
  header: ReactNode;
  accessibilityLabel: string;
  children: ReactNode;
  defaultOpen?: boolean;
}

/** Tap-to-expand block (replaces the web's <details>). */
export function Disclosure({ header, accessibilityLabel, children, defaultOpen = false }: DisclosureProps) {
  const [open, setOpen] = useState(defaultOpen);
  const Chevron = open ? ChevronUp : ChevronDown;
  return (
    <View>
      <PressableScale
        onPress={() => setOpen((o) => !o)}
        pressScale={0.99}
        accessibilityLabel={accessibilityLabel}
        accessibilityState={{ expanded: open }}
        style={{ minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: space.sm }}
      >
        <View style={{ flex: 1 }}>{header}</View>
        <Chevron size={18} color={colors.textTertiary} />
      </PressableScale>
      {open ? <View style={{ marginTop: space.sm }}>{children}</View> : null}
    </View>
  );
}
