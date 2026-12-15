import { demoUsers, careGroupsSeed, pelayananCheckinSeed } from '../data/seed'
import {
  attendanceEditDeadline,
  buildNotifications,
  capacityStatus,
  computeAttendanceStats,
  computeJourneyProgress,
  computeServiceRecap,
  daysUntilBirthday,
  formatBirthDate,
  formatLongDate,
  formatShortDate,
  greeting,
  isAttendanceLocked,
  isPastMeeting,
  nextPromotionRole,
  shiftDate,
  summarizeStatistik,
  averageAttendancePct,
  selectAllUsers,
  selectUser,
  windowLabel,
} from '../logic'
import { createInitialState } from '../../store/initialState'
import type { DomainState, User } from '../types'

function stateFor(userId: string): { state: DomainState; user: User } {
  const state = { ...createInitialState(), authUserId: userId }
  const user = selectUser(state)
  if (!user) throw new Error('user missing')
  return { state, user }
}

const cg1 = careGroupsSeed[0]!

describe('date', () => {
  it('formats long, short and birth dates in Indonesian regardless of locale', () => {
    expect(formatLongDate('2026-08-13')).toBe('Kamis, 13 Agustus 2026')
    expect(formatLongDate('2026-08-13T09:00:00.000Z')).toBe('Kamis, 13 Agustus 2026')
    expect(formatShortDate('2026-08-13')).toBe('13 Agu')
    expect(formatBirthDate('08-20')).toBe('20 Agustus')
  })

  it('shifts dates across month/year boundaries without timezone drift', () => {
    expect(shiftDate('2026-08-13', -13)).toBe('2026-07-31')
    expect(shiftDate('2026-01-01', -1)).toBe('2025-12-31')
    expect(shiftDate('2026-02-28', 1)).toBe('2026-03-01')
  })

  it('knows past meetings and the 14-day attendance lock', () => {
    expect(isPastMeeting('2026-08-12')).toBe(true)
    expect(isPastMeeting('2026-08-13')).toBe(false)
    expect(isAttendanceLocked('2026-07-30')).toBe(false) // exactly 14 days ago
    expect(isAttendanceLocked('2026-07-29')).toBe(true)
    expect(attendanceEditDeadline('2026-07-30')).toBe('2026-08-13')
  })

  it('computes days until birthday with year rollover', () => {
    expect(daysUntilBirthday('08-14')).toBe(1)
    expect(daysUntilBirthday('08-13')).toBe(0)
    expect(daysUntilBirthday('08-12')).toBe(364)
  })

  it('greets by first name', () => {
    expect(greeting('Calvin Tanto')).toBe('Selamat pagi, Calvin')
    expect(greeting('Calvin Tanto', 19)).toBe('Selamat malam, Calvin')
  })
})

describe('attendance streak', () => {
  it('Calvin (m3) has streak 1', () => {
    expect(computeAttendanceStats(cg1.meetings, 'm3')).toEqual({ streak: 1, totalHadir: 2, totalPertemuan: 3 })
  })
  it('Andra (m1) has streak 3', () => {
    expect(computeAttendanceStats(cg1.meetings, 'm1').streak).toBe(3)
  })
})

describe('journey progress', () => {
  it('Calvin', () => {
    const { state, user } = stateFor('u_jemaat')
    const j = computeJourneyProgress(state, user)
    expect(j.rooted.meta).toBe('Belum dimulai · 5/25 hari')
    expect(j.branching.meta).toBe('Belum dimulai · 0/2 orang')
    expect(j.growing.meta).toBe('Belum dimulai · 2/4 kali hadir')
    expect(j.fruitful.meta).toBe('Tahap 2 dari 6 · Member Aktif')
    expect(j.rooted.pct).toBe(20)
  })

  it('Andra', () => {
    const { state, user } = stateFor('u_ketua')
    const j = computeJourneyProgress(state, user)
    expect(j.rooted.meta).toBe('Mulai Berakar · 26/75 hari')
    expect(j.branching.meta).toBe('Mulai Beranting · 2/4 orang')
    expect(j.growing.meta).toBe('Belum dimulai · 3/4 kali hadir')
    expect(j.fruitful.meta).toBe('Tahap 6 dari 6 · Leader')
    expect(j.fruitful.pct).toBe(100)
  })

  it('a user without a Care Group sits at stage 1', () => {
    const { state, user } = stateFor('u_coach')
    expect(computeJourneyProgress(state, user).fruitful.meta).toBe('Tahap 1 dari 6 · Member')
  })
})

describe('service recap', () => {
  it('groups by bidang, counts distinct people, sorts by people then name', () => {
    const recap = computeServiceRecap(pelayananCheckinSeed)
    expect(recap.slice(0, 4).map((r) => [r.roleName, r.memberCount])).toEqual([
      ['Usher', 3],
      ['Komisi Pemuda', 2],
      ['Multimedia', 2],
      ['Tim Doa', 2],
    ])
    expect(recap.map((r) => r.roleName).slice(4)).toEqual(['Ibadah KBU', 'Leksionari', 'Tim Bunga'])
  })

  it('counts a repeat check-in once per person but keeps totals', () => {
    const [first] = pelayananCheckinSeed
    const recap = computeServiceRecap([first!, { ...first!, id: 'x', date: '2026-08-09' }])
    expect(recap[0]).toMatchObject({ memberCount: 1, totalCheckins: 2 })
    expect(recap[0]!.members[0]).toMatchObject({ count: 2, last: '2026-08-09' })
  })
})

describe('notifications', () => {
  const count = (id: string) => {
    const { state, user } = stateFor(id)
    return buildNotifications(state, user)
  }

  it('member has 4', () => {
    const items = count('u_jemaat')
    expect(items).toHaveLength(4)
    expect(items.map((i) => i.id)).toEqual(['mt', 'bd-m1', 'bd-m6', 'ann'])
  })
  it('leader has 5, attendance first, with expo-router hrefs', () => {
    const items = count('u_ketua')
    expect(items).toHaveLength(5)
    expect(items[0]).toMatchObject({ id: 'att', href: '/admin?tab=kehadiran' })
    expect(items.find((i) => i.id === 'mt')?.href).toBe('/komsel')
  })
  it('super admin has 3', () => {
    const items = count('u_super')
    expect(items.map((i) => i.id)).toEqual(['reg', 'apps', 'ann'])
    expect(items[0]!.sub).toBe('Rina Wijayanti, Yusuf Hartono')
  })
  it('coach has 5', () => {
    const items = count('u_coach')
    expect(items).toHaveLength(5)
    expect(items.map((i) => i.id)).toEqual(['tf', 'ev-e5', 'ev-e8', 'cg', 'ann'])
    expect(items.find((i) => i.id === 'tf')?.href).toBe('/temu-firman')
  })
})

describe('stats & misc', () => {
  it('average attendance over past meetings', () => {
    expect(averageAttendancePct(cg1)).toBe(Math.round((6 + 5 + 6) / 21 * 100))
    expect(averageAttendancePct(careGroupsSeed[2]!)).toBeNull()
  })

  it('summarizes tier coverage for a leader group', () => {
    const state = createInitialState()
    const s = summarizeStatistik({ ...state, allUsers: selectAllUsers(state) }, [cg1])
    expect(s.totalMembers).toBe(7)
    expect(s.membersWithAccount).toBe(2)
    expect(s.berakar).toMatchObject({ eligible: 2, atLeastOne: 1 }) // only Andra has a reading tier
    expect(s.berakar.counts.coklat).toBe(1)
    expect(s.beranting).toMatchObject({ eligible: 7, atLeastOne: 1 })
  })

  it('capacity status', () => {
    expect(capacityStatus(3).label).toBe('Kekurangan anggota')
    expect(capacityStatus(4).label).toBe('Anggota cukup')
    expect(capacityStatus(15).label).toBe('Siap membelah')
  })

  it('promotion path', () => {
    expect(nextPromotionRole('Anggota Baru')).toBe('Pengurus CG')
    expect(nextPromotionRole('Anggota')).toBe('Pengurus CG')
    expect(nextPromotionRole('Pengurus CG')).toBe('Calon Leader')
    expect(nextPromotionRole('Calon Leader')).toBe('Kandidat Leader')
    expect(nextPromotionRole('Kandidat Leader')).toBeNull()
    expect(nextPromotionRole('Leader')).toBeNull()
  })

  it('window labels', () => {
    expect(windowLabel(30)).toBe('sebulan')
    expect(windowLabel(1095)).toBe('3 tahun')
    expect(windowLabel(7)).toBe('7 hari')
  })

  it('has the four demo accounts', () => {
    expect(demoUsers.map((u) => u.role)).toEqual(['jemaat', 'admin', 'super_admin', 'coach'])
  })
})
