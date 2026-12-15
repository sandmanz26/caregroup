import type { ReactNode } from 'react';
import { View } from 'react-native';
import { ChipTabs, Screen, ScreenTitle, space } from '@/ui';

interface PanelHeaderProps<T extends string> {
  overline: string;
  title: string;
  subtitle?: string;
  tabs: { value: T; label: string }[];
  tab: T;
  onTabChange: (tab: T) => void;
  counts?: Partial<Record<T, number>>;
}

/** Large title + chip tabs. Used by `PanelShell` and as the header of tabs that render their own virtualized list. */
export function PanelHeader<T extends string>({ overline, title, subtitle, tabs, tab, onTabChange, counts }: PanelHeaderProps<T>) {
  return (
    <View style={{ gap: space.lg }}>
      <ScreenTitle overline={overline} title={title} subtitle={subtitle} />
      <ChipTabs items={tabs} value={tab} onChange={onTabChange} counts={counts} />
    </View>
  );
}

interface PanelShellProps<T extends string> extends PanelHeaderProps<T> {
  children: ReactNode;
}

/** Large-title screen + chip tabs shared by the three role panels. */
export function PanelShell<T extends string>({ overline, title, subtitle, tabs, tab, onTabChange, counts, children }: PanelShellProps<T>) {
  return (
    <Screen overline={overline} title={title} subtitle={subtitle}>
      <ChipTabs items={tabs} value={tab} onChange={onTabChange} counts={counts} />
      {children}
    </Screen>
  );
}
