import type { ReactNode } from 'react';
import { View } from 'react-native';
import { Card, Text, colors, space } from '@/ui';

/** Bordered card that reads well both on the page background and inside a (white) sheet. */
export function Panel({ title, children, gap = space.md }: { title?: string; children: ReactNode; gap?: number }) {
  return (
    <Card style={{ borderWidth: 1, borderColor: colors.separator, gap }}>
      {title ? <Text variant="overline" color={colors.textSecondary} accessibilityRole="header">{title}</Text> : null}
      <View style={{ gap }}>{children}</View>
    </Card>
  );
}
