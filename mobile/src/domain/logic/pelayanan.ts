import type { PelayananCheckin, ServiceRecapRole, User } from '../types'
import { isMemberStage } from './members'

/**
 * Rekap pelayanan: dikelompokkan per bidang; jumlah anggota = orang yang berbeda (bukan jumlah presensi).
 * Sorted by distinct people (desc), then bidang name.
 */
export function computeServiceRecap(checkins: readonly PelayananCheckin[]): ServiceRecapRole[] {
  const byRole = new Map<string, Map<string | null, { name: string; careGroupName: string; count: number; last: string }>>()
  for (const c of checkins) {
    let people = byRole.get(c.roleName)
    if (!people) {
      people = new Map()
      byRole.set(c.roleName, people)
    }
    const prev = people.get(c.memberId)
    people.set(c.memberId, {
      name: c.memberName,
      careGroupName: c.careGroupName,
      count: (prev?.count ?? 0) + 1,
      last: prev && prev.last > c.date ? prev.last : c.date,
    })
  }
  return [...byRole.entries()]
    .map(([roleName, people]) => {
      const members = [...people.entries()]
        .map(([memberId, p]) => ({ memberId, ...p }))
        .sort((a, b) => a.name.localeCompare(b.name))
      return {
        roleName,
        memberCount: members.length,
        totalCheckins: members.reduce((s, m) => s + m.count, 0),
        members,
      }
    })
    .sort((a, b) => b.memberCount - a.memberCount || a.roleName.localeCompare(b.roleName))
}

/** Only members (role jemaat) who have reached "Member Care Group" or beyond can apply for a pelayanan. */
export function canApplyForPelayanan(user: Pick<User, 'role' | 'journeyStageId'>): boolean {
  return user.role === 'jemaat' && isMemberStage(user.journeyStageId)
}
