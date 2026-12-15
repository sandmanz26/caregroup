import { router } from 'expo-router';
import type { AppHref, AppPath } from '@/domain/types';

/** Tab routes (typed so a renamed route is caught here). */
const TAB_ROUTES = ['/', '/komsel', '/temu-firman', '/presensi', '/admin', '/profil'] as const satisfies readonly AppPath[];
const TAB_PATHS: ReadonlySet<string> = new Set<string>(TAB_ROUTES);

/** Tabs are switched to (no duplicate history); everything else is pushed on the stack. */
export function go(href: AppHref): void {
  const path = href.split('?')[0] ?? href;
  if (TAB_PATHS.has(path)) router.navigate(href);
  else router.push(href);
}
