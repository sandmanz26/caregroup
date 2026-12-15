import { cgGrowthTiers, invitationTiers, readingTiers } from '../data/seed'
import type { CareGroup, DateString, DomainState, Member, Tier, TierCoverage } from '../types'
import { isPastMeeting, TODAY } from './date'
import { computeTierStats } from './tiers'

/**
 * Average meeting attendance of a group over past meetings, as a rounded percentage.
 * Null when there is nothing to average (no past meetings or no members).
 */
export function averageAttendancePct(group: CareGroup, todayStr: DateString = TODAY): number | null {
  const past = group.meetings.filter((m) => isPastMeeting(m.date, todayStr))
  const totalSlots = past.length * group.members.length
  if (totalSlots === 0) return null
  const totalPresent = past.reduce((sum, m) => sum + Object.values(m.attendance).filter(Boolean).length, 0)
  return Math.round((totalPresent / totalSlots) * 100)
}

export type AttendanceBadgeColor = 'coklat' | 'hijaumuda' | 'good'

/** Badge color for an average attendance percentage. */
export function attendanceBadgeColor(pct: number): AttendanceBadgeColor {
  return pct < 50 ? 'coklat' : pct < 80 ? 'hijaumuda' : 'good'
}

/** Komsel header badge: pct + color, or null when not computable. */
export function avgAttendanceStatus(
  group: CareGroup,
  todayStr: DateString = TODAY,
): { pct: number; color: AttendanceBadgeColor } | null {
  const pct = averageAttendancePct(group, todayStr)
  return pct === null ? null : { pct, color: attendanceBadgeColor(pct) }
}

/**
 * Coverage-based summary: how many members currently hold each tier, plus how many reached at least
 * the lowest one. `getDates` returning null (not just []) means "no data source for this member"
 * (used for Berakar: members without a login account have no reading history) so they're excluded
 * from the denominator rather than counted as zero.
 */
export function summarizeTierCoverage<M>(
  members: readonly M[],
  tiers: readonly Tier[],
  getDates: (member: M) => readonly DateString[] | null,
  todayStr: DateString = TODAY,
): TierCoverage {
  let eligible = 0
  let atLeastOne = 0
  const counts: Record<string, number> = Object.fromEntries(tiers.map((t) => [t.id, 0]))
  for (const m of members) {
    const dates = getDates(m)
    if (dates === null) continue
    eligible++
    const stats = computeTierStats(dates, tiers, todayStr)
    if (stats.currentTier) {
      atLeastOne++
      counts[stats.currentTier.id] = (counts[stats.currentTier.id] ?? 0) + 1
    }
  }
  return { eligible, atLeastOne, counts }
}

export interface StatistikSummary {
  totalMembers: number
  /** Overall average attendance across the given groups (slot-weighted); null if none. */
  avgAttendancePct: number | null
  perGroupAttendance: { id: string; name: string; pct: number | null }[]
  bertumbuh: TierCoverage
  beranting: TierCoverage
  berakar: TierCoverage
  /** Members that have a login account (the Berakar denominator). */
  membersWithAccount: number
}

/** Statistik tab data for a Leader (one group) or a Coach (all coached groups combined). */
export function summarizeStatistik(
  state: Pick<DomainState, 'bibleReadingCheckins' | 'invitations'> & { allUsers: readonly { id: string; memberId?: string | null }[] },
  groups: readonly CareGroup[],
  todayStr: DateString = TODAY,
): StatistikSummary {
  const allMembers: (Member & { groupId: string })[] = groups.flatMap((g) => g.members.map((m) => ({ ...m, groupId: g.id })))

  let slots = 0
  let present = 0
  for (const g of groups) {
    for (const m of g.meetings.filter((mt) => isPastMeeting(mt.date, todayStr))) {
      slots += g.members.length
      present += Object.values(m.attendance).filter(Boolean).length
    }
  }

  const accountOf = (memberId: string) => state.allUsers.find((u) => u.memberId === memberId)

  const bertumbuh = summarizeTierCoverage(allMembers, cgGrowthTiers, (m) => {
    const g = groups.find((gr) => gr.id === m.groupId)
    return (g?.meetings ?? []).filter((meet) => meet.attendance[m.id]).map((meet) => meet.date)
  }, todayStr)
  const beranting = summarizeTierCoverage(
    allMembers,
    invitationTiers,
    (m) => state.invitations.filter((i) => i.memberId === m.id).map((i) => i.date),
    todayStr,
  )
  const berakar = summarizeTierCoverage(allMembers, readingTiers, (m) => {
    const account = accountOf(m.id)
    if (!account) return null
    return state.bibleReadingCheckins.filter((c) => c.userId === account.id).map((c) => c.date)
  }, todayStr)

  return {
    totalMembers: allMembers.length,
    avgAttendancePct: slots > 0 ? Math.round((present / slots) * 100) : null,
    perGroupAttendance: groups.map((g) => ({ id: g.id, name: g.name, pct: averageAttendancePct(g, todayStr) })),
    bertumbuh,
    beranting,
    berakar,
    membersWithAccount: allMembers.filter((m) => accountOf(m.id)).length,
  }
}
