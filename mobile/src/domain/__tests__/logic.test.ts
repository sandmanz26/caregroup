import { attendanceBadgeColor, computeAttendanceStats, latestIncompleteMeeting } from '../logic/attendance'
import { capacityStatus } from '../logic/capacity'
import { isMemberStage, upcomingBirthdays } from '../logic/members'
import { buildNotifications } from '../logic/notifications'
import { nextMilestoneEvent } from '../logic/events'
import type { CareGroup, Event, Meeting, User } from '../types'

const member = { id: 'm1', name: 'Andra', initials: 'A', role: 'Leader' as const, birthDate: '08-20' }
const meeting = (date: string, attendance: Record<string, boolean>): Meeting => ({
  id: `mt-${date}`,
  date,
  topic: 'Pertemuan',
  attendance,
  attendanceNotes: {},
})
const group: CareGroup = {
  id: 'cg1',
  code: '0101',
  name: 'CG',
  quote: '',
  description: '',
  category: 'Komunitas Persekutuan',
  leaderId: 'm1',
  leaderName: 'Andra',
  coachId: null,
  coachName: 'Belum ditentukan',
  meetingDay: 'Rabu',
  meetingTime: '19:00',
  meetingLocation: 'Rumah',
  frequency: '2x per bulan',
  members: [member],
  meetings: [meeting('2026-08-12', { m1: true }), meeting('2026-08-05', { m1: false })],
  activityPhotos: [],
}
const user: User = {
  id: 'u1',
  name: 'Andra',
  initials: 'A',
  phone: '0812',
  role: 'admin',
  journeyStageId: 'leader',
  careGroupId: 'cg1',
  memberId: 'm1',
}

describe('domain logic', () => {
  it('computes attendance streak and capacity', () => {
    expect(computeAttendanceStats(group.meetings, 'm1', '2026-08-13')).toEqual({ streak: 1, totalHadir: 1, totalPertemuan: 2 })
    expect(attendanceBadgeColor(81)).toBe('good')
    expect(capacityStatus(3).color).toBe('coklat')
    expect(capacityStatus(4).color).toBe('good')
    expect(capacityStatus(15).color).toBe('merah')
  })

  it('handles membership stage and birthdays', () => {
    expect(isMemberStage('active')).toBe(true)
    expect(isMemberStage('newcomer')).toBe(false)
    expect(upcomingBirthdays([member], '2026-08-13', 30)[0]?.daysUntil).toBe(7)
  })

  it('finds upcoming milestone event and incomplete meeting', () => {
    const event: Event = {
      id: 'e1',
      date: '2026-08-20',
      time: '19:00',
      title: 'Coaching',
      category: 'Coaching',
      location: 'Ruang 1',
      milestoneId: 'first',
    }
    expect(nextMilestoneEvent([event], 'first', '2026-08-13')?.id).toBe('e1')
    expect(latestIncompleteMeeting(group, '2026-08-13')).toBeUndefined()
  })

  it('derives notifications from provided API data', () => {
    const notifications = buildNotifications(
      {
        careGroups: [group],
        renunganList: [],
        bibleReadingCheckins: [],
        serviceApplications: [],
        pendingRegistrations: [],
        transferRequests: [],
        events: [],
        announcements: [],
      },
      user,
      '2026-08-01',
    )
    expect(notifications.some((n) => n.id === 'mt')).toBe(true)
  })
})
