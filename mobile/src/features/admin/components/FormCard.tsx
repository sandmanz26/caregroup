import type { ReactNode } from 'react';
import { View } from 'react-native';
import { Card, colors, space, Text } from '@/ui';

/** Card with a heading, optional helper text and a vertical stack of form fields. */
export function FormCard({ title, description, children }: { title: string; description?: string; children: ReactNode }) {
  return (
    <Card style={{ gap: space.md }}>
      <View style={{ gap: space.xs }}>
        <Text variant="headline" accessibilityRole="header">{title}</Text>
        {description ? <Text variant="callout" color={colors.textSecondary}>{description}</Text> : null}
      </View>
      {children}
    </Card>
  );
}

/** Vertical stack used as every tab body. */
export function Stack({ children, gap = space.lg }: { children: ReactNode; gap?: number }) {
  return <View style={{ gap }}>{children}</View>;
}
