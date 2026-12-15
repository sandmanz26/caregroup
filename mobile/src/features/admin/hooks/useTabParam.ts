import { router, useLocalSearchParams } from 'expo-router';
import { useCallback } from 'react';

/** Selected tab kept in the URL (`/admin?tab=…`) so deep links and notifications land on the right tab. */
export function useTabParam<T extends string>(ids: readonly T[], fallback: T): [T, (tab: T) => void] {
  const { tab } = useLocalSearchParams<{ tab?: string | string[] }>();
  const raw = Array.isArray(tab) ? tab[0] : tab;
  const current = ids.find((id) => id === raw) ?? fallback;
  const setTab = useCallback((next: T) => router.setParams({ tab: next }), []);
  return [current, setTab];
}
