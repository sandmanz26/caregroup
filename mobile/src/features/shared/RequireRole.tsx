import type { ReactNode } from 'react';
import { Redirect, type Href } from 'expo-router';
import { canAccess } from '@/domain/logic';
import type { Role } from '@/domain/types';
import { useAuthStore } from '@/application/auth/authStore';

/**
 * Route guard for deep links: renders `children` only for the allowed roles, otherwise redirects.
 * Pure UX — it keeps people off screens their navigation hides; it does not protect data
 * (server-side RBAC is mandatory, see SECURITY.md).
 */
export function RequireRole({ roles, redirectTo = '/', children }: { roles: readonly Role[]; redirectTo?: Href; children: ReactNode }) {
  const user = useAuthStore((state) => state.user);
  if (!user) return null; // signed out: Stack.Protected is already sending us to the login screen
  if (!canAccess(user.role, roles)) return <Redirect href={redirectTo} />;
  return <>{children}</>;
}
