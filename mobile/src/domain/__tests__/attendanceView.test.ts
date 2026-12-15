import { careGroupsSeed, journeyStages } from '../data/seed'
import {
  ROUTE_ROLES,
  attendanceMeetingView,
  buildNotifications,
  canAccess,
  canApplyForPelayanan,
  dateOptions,
  filterMembers,
  greetingName,
  hadirCount,
  isMemberStage,
  latestIncompleteMeeting,
  nextMilestoneEvent,
  prayerAuthor,
  sortMeetingsRecentFirst,
  upcomingBirthdays,
} from '../logic'
import type { Event, Meeting, Member } from '../types'
import { createInitialState } from '../../store/initialState'

const TODAY = '2026-08-13'

function meeting(id: string, date: string, attendance: Record<string, boolean>): Meeting {
  return { id, date, topic: id, description: '', attendance, attendanceNotes: {} } as unknown as Meeting
}
const member = (id: string, birthDate?: string): Member =>
  ({ id, name: id, initials: id.slice(0, 2).toUpperCase(), role: 'Anggota', phone: '', address: '', university: '', birthDate }) as Member

describe('attendance view-model', () => {
  it('counts hadir and sorts newest first without mutating', () => {
    const ms = [meeting('a', '2026-07-01', { x: true, y: false }), meeting('b', '2026-08-01', { x: true, y: true })]
    expect(hadirCount(ms[0]!)).toBe(1)
    expect(sortMeetingsRecentFirst(ms).map((m) => m.id)).toEqual(['b', 'a'])
    expect(ms.map((m) => m.id)).toEqual(['a', 'b'])
  })

  it('locks a meeting once the 14-day edit window has passed', () => {
    const open = attendanceMeetingView(meeting('o', '2026-07-30', { x: true }), 3, TODAY)
    expect(open).toEqual({ hadirCount: 1, totalMembers: 3, locked: false, editDeadline: '2026-08-13' })
    expect(attendanceMeetingView(meeting('l', '2026-07-29', {}), 3, TODAY).locked).toBe(true)
  })

  it('filters members by id, or returns everyone', () => {
    const ms = [member('a'), member('b')]
    expect(filterMembers(ms, '').map((m) => m.id)).toEqual(['a', 'b'])
    expect(filterMembers(ms, 'b').map((m) => m.id)).toEqual(['b'])
    expect(filterMembers(ms, 'zzz')).toEqual([])
  })
})

describe('latestIncompleteMeeting', () => {
  const members = [member('a'), member('b')]
  it('picks the newest past, still-editable meeting with missing attendance', () => {
    const group = {
      members,
      meetings: [
        meeting('future', '2026-08-20', {}),
        meeting('complete', '2026-08-10', { a: true, b: false }),
        meeting('incomplete-new', '2026-08-06', { a: true }),
        meeting('incomplete-old', '2026-07-31', {}),
        meeting('locked', '2026-07-01', {}),
      ],
    }
    expect(latestIncompleteMeeting(group, TODAY)?.id).toBe('incomplete-new')
  })
  it('returns undefined when everything is complete, locked or in the future', () => {
    expect(latestIncompleteMeeting({ members, meetings: [meeting('f', '2026-08-20', {}), meeting('l', '2026-07-01', {})] }, TODAY)).toBeUndefined()
  })
  it('drives the leader notification (reused, not duplicated)', () => {
    const state = createInitialState()
    const leader = { ...state, authUserId: 'u_ketua' }
    const group = careGroupsSeed[0]!
    const user = { id: 'u_ketua', name: 'Andra', initials: 'A', phone: '', role: 'admin', journeyStageId: 'leader', careGroupId: group.id, memberId: null } as const
    const att = buildNotifications(leader, user).find((n) => n.id === 'att')
    const expected = latestIncompleteMeeting(group)
    expect(att?.sub.startsWith(expected ? expected.topic : '###')).toBe(true)
  })
})

describe('upcomingBirthdays', () => {
  it('returns birthdays within 30 days, today included, soonest first', () => {
    const ms = [member('far', '03-01'), member('today', '08-13'), member('soon', '08-20'), member('edge', '09-12'), member('over', '09-13'), member('none')]
    const out = upcomingBirthdays(ms, TODAY)
    expect(out.map((x) => [x.member.id, x.daysUntil])).toEqual([['today', 0], ['soon', 7], ['edge', 30]])
  })
  it('rolls a passed birthday over to next year', () => {
    expect(upcomingBirthdays([member('p', '08-12')], TODAY)).toEqual([])
    expect(upcomingBirthdays([member('p', '08-12')], TODAY, 400)[0]?.daysUntil).toBe(364)
  })
})

describe('membership / eligibility', () => {
  it.each([
    ['newcomer', false],
    ['first', false],
    ['second', false],
    ['active', true],
    ['leader', true],
    ['coach', true],
    ['unknown', false],
  ])('isMemberStage(%s) = %s', (stage, expected) => expect(isMemberStage(stage)).toBe(expected))

  it('covers every journey stage', () => expect(journeyStages.every((s) => typeof isMemberStage(s.id) === 'boolean')).toBe(true))

  it('only members at Member Care Group or beyond may apply for a pelayanan', () => {
    expect(canApplyForPelayanan({ role: 'jemaat', journeyStageId: 'active' })).toBe(true)
    expect(canApplyForPelayanan({ role: 'jemaat', journeyStageId: 'second' })).toBe(false)
    expect(canApplyForPelayanan({ role: 'admin', journeyStageId: 'leader' })).toBe(false)
  })
})

describe('greetingName', () => {
  it.each([
    ['Calvin Tanto', 'Calvin'],
    ['Pdt. Budi Santoso', 'Pdt. Budi'],
    ['  Pdt.   Yohanes  Lee ', 'Pdt. Yohanes'],
    ['Pdt.', 'Pdt.'],
    ['', ''],
  ])('%j -> %j', (input, expected) => expect(greetingName(input)).toBe(expected))
})

describe('nextMilestoneEvent', () => {
  const ev = (id: string, date: string, milestoneId: string): Event => ({ id, date, milestoneId } as unknown as Event)
  it('is the earliest upcoming event for that milestone', () => {
    const events = [ev('late', '2026-09-01', 'first'), ev('past', '2026-08-01', 'first'), ev('soon', '2026-08-19', 'first'), ev('other', '2026-08-14', 'second')]
    expect(nextMilestoneEvent(events, 'first', TODAY)?.id).toBe('soon')
    expect(nextMilestoneEvent(events, 'cgLeader', TODAY)).toBeUndefined()
    expect(nextMilestoneEvent([ev('today', TODAY, 'first')], 'first', TODAY)?.id).toBe('today')
  })
})

describe('dateOptions', () => {
  it('builds a future window starting today', () => {
    const o = dateOptions('future', 3, { todayStr: TODAY })
    expect(o.map((x) => x.value)).toEqual(['2026-08-13', '2026-08-14', '2026-08-15'])
    expect(o[0]!.label).toBe('Kamis, 13 Agustus 2026')
  })
  it('builds a past window ending today', () => {
    expect(dateOptions('past', 3, { todayStr: TODAY }).map((x) => x.value)).toEqual(['2026-08-13', '2026-08-12', '2026-08-11'])
  })
  it('keeps an out-of-window saved value selectable (first)', () => {
    expect(dateOptions('future', 2, { todayStr: TODAY, includeValue: '2026-01-01' }).map((x) => x.value)).toEqual(['2026-01-01', '2026-08-13', '2026-08-14'])
    expect(dateOptions('future', 2, { todayStr: TODAY, includeValue: '2026-08-14' })).toHaveLength(2)
  })
})

describe('route access (UX guards, prd.md AppShell rules)', () => {
  it('Doa: only super admin and coach', () => {
    expect(canAccess('super_admin', ROUTE_ROLES.doa)).toBe(true)
    expect(canAccess('coach', ROUTE_ROLES.doa)).toBe(true)
    expect(canAccess('admin', ROUTE_ROLES.doa)).toBe(false)
    expect(canAccess('jemaat', ROUTE_ROLES.doa)).toBe(false)
  })
  it('Jadwal and Admin: everyone except members', () => {
    for (const route of [ROUTE_ROLES.jadwal, ROUTE_ROLES.admin]) {
      expect(canAccess('jemaat', route)).toBe(false)
      expect(['admin', 'coach', 'super_admin'].every((r) => canAccess(r as 'admin', route))).toBe(true)
    }
  })
  it('Presensi tab: members only; signed-out never', () => {
    expect(canAccess('jemaat', ROUTE_ROLES.presensiTab)).toBe(true)
    expect(canAccess('admin', ROUTE_ROLES.presensiTab)).toBe(false)
    expect(canAccess(null, ROUTE_ROLES.presensiTab)).toBe(false)
    expect(canAccess(undefined, ROUTE_ROLES.doa)).toBe(false)
  })
})

describe('prayerAuthor', () => {
  it('never reveals a name for anonymous prayers', () => {
    expect(prayerAuthor({ name: 'Budi', isAnonymous: true })).toBe('Anonim')
    expect(prayerAuthor({ name: 'Budi', isAnonymous: false })).toBe('Budi')
    expect(prayerAuthor({ name: '', isAnonymous: false })).toBe('Anonim')
    expect(prayerAuthor({ name: 'Budi' })).toBe('Budi')
  })
})
