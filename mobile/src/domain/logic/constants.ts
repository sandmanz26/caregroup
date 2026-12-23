import type { JourneyStage } from '../types'

/** Static journey stage order used by pure domain helpers (labels/catalog come from `/meta`). */
export const journeyStages: JourneyStage[] = [
  { id: 'newcomer', label: 'New Comer' },
  { id: 'first', label: 'First Coaching' },
  { id: 'second', label: 'Second Coaching' },
  { id: 'active', label: 'Member Care Group' },
  { id: 'leader', label: 'Training Leader' },
  { id: 'coach', label: 'Training Coach' },
]

export const CG_MIN_MEMBERS = 4
export const CG_MAX_MEMBERS = 15
