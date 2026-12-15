import { CG_MAX_MEMBERS, CG_MIN_MEMBERS } from '../data/seed'
import type { CapacityStatus } from '../types'

/** Care Group size health: below minimum, ready to split (multiply), or just right. */
export function capacityStatus(count: number): CapacityStatus {
  if (count < CG_MIN_MEMBERS) return { color: 'coklat', label: 'Kekurangan anggota' }
  if (count >= CG_MAX_MEMBERS) return { color: 'merah', label: 'Siap membelah' }
  return { color: 'good', label: 'Anggota cukup' }
}
