import { JOURNEY_STAGES } from './reference-data.js'
import type { DateString } from './date.js'

export interface PelayananCheckinLike {
  memberId: string | null
  memberName: string
  careGroupName: string
  roleName: string
  date: DateString
}

export interface ServiceRecapMember {
  memberId: string | null
  name: string
  careGroupName: string
  count: number
  last: DateString
}

export interface ServiceRecapRole {
  roleName: string
  memberCount: number
  totalCheckins: number
  members: ServiceRecapMember[]
}

/**
 * Rekap pelayanan: grouped per bidang; jumlah anggota = orang berbeda (bukan jumlah presensi).
 * Sorted by distinct people (desc), then bidang name.
 */
export function computeServiceRecap(checkins: readonly PelayananCheckinLike[]): ServiceRecapRole[] {
  const byRole = new Map<string, Map<string, ServiceRecapMember>>()
  for (const checkin of checkins) {
    let people = byRole.get(checkin.roleName)
    if (!people) {
      people = new Map()
      byRole.set(checkin.roleName, people)
    }
    const key = checkin.memberId ?? `name:${checkin.memberName}`
    const prev = people.get(key)
    people.set(key, {
      memberId: checkin.memberId,
      name: checkin.memberName,
      careGroupName: checkin.careGroupName,
      count: (prev?.count ?? 0) + 1,
      last: prev && prev.last > checkin.date ? prev.last : checkin.date,
    })
  }

  return [...byRole.entries()]
    .map(([roleName, people]) => {
      const members = [...people.values()].sort((a, b) => a.name.localeCompare(b.name))
      return {
        roleName,
        memberCount: members.length,
        totalCheckins: members.reduce((sum, m) => sum + m.count, 0),
        members,
      }
    })
    .sort((a, b) => b.memberCount - a.memberCount || a.roleName.localeCompare(b.roleName))
}

/** True once a journey stage is "Member Care Group" (id 'active') or beyond. */
export function isMemberStage(stageId: string | null | undefined): boolean {
  const stage = JOURNEY_STAGES.findIndex((s) => s.id === stageId)
  const member = JOURNEY_STAGES.findIndex((s) => s.id === 'active')
  return stage >= 0 && stage >= member
}

/** Only members (role jemaat) who have reached "Member Care Group" or beyond can apply. */
export function canApplyForPelayanan(user: { role: string; journeyStageId: string | null | undefined }): boolean {
  return user.role === 'jemaat' && isMemberStage(user.journeyStageId)
}
