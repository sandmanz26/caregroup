/**
 * One-step-at-a-time promotion path a Ketua Komsel can move a member along
 * (Anggota Baru/Anggota → Pengurus CG → Calon Leader → Kandidat Leader).
 * Reaching "Leader" itself stays a Super Admin-only action (leader reassignment).
 */
export function nextPromotionRole(role: string): string | null {
  if (role === 'Leader' || role === 'Kandidat Leader') return null
  if (role === 'Calon Leader') return 'Kandidat Leader'
  if (role === 'Pengurus CG') return 'Calon Leader'
  return 'Pengurus CG'
}
