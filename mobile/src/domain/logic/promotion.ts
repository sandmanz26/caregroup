import type { MemberRole } from '../types'

/**
 * The one-step-at-a-time promotion path a Ketua Komsel can move a member along. Reaching "Leader"
 * itself stays a separate, Super Admin-only action (leader reassignment) — this only covers the
 * stages below it. Returns null once a member is at the top of this ladder (or already Leader).
 */
export function nextPromotionRole(role: MemberRole): MemberRole | null {
  if (role === 'Leader' || role === 'Kandidat Leader') return null
  if (role === 'Calon Leader') return 'Kandidat Leader'
  if (role === 'Pengurus CG') return 'Calon Leader'
  return 'Pengurus CG'
}
