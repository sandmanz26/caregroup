import type { Role } from '../types'

/**
 * Which roles may open which guarded routes (prd.md §4 Navigation + Decision Log #6, #15):
 *  - Jadwal: every role except Anggota (hidden from the member nav);
 *  - Doa: Super Admin and Coach only (hidden from Anggota and Ketua Komsel);
 *  - Admin tab: every role except Anggota (each role gets its own panel);
 *  - Presensi tab: Anggota only (other roles use the /presensi-pelayanan stack screen).
 *
 * These are UX guards so a deep link doesn't land on a screen the nav hides. They are NOT access
 * control: the server must enforce RBAC (see SECURITY.md).
 */
export const ROUTE_ROLES = {
  admin: ['admin', 'coach', 'super_admin'],
  presensiTab: ['jemaat'],
  jadwal: ['admin', 'coach', 'super_admin'],
  doa: ['coach', 'super_admin'],
} as const satisfies Record<string, readonly Role[]>

export type GuardedRoute = keyof typeof ROUTE_ROLES

export function canAccess(role: Role | null | undefined, allowed: readonly Role[]): boolean {
  return !!role && allowed.includes(role)
}
