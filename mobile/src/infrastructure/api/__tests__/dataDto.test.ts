import { careGroupDetailSchema, careGroupStatisticsSchema, careGroupSummarySchema } from '../dto/careGroup'
import { announcementsSchema } from '../dto/announcement'
import { eventsSchema } from '../dto/event'
import { materiListSchema } from '../dto/materi'
import { appMetaSchema } from '../dto/meta'
import { pelayananCheckinListSchema } from '../dto/pelayanan'
import { serviceApplicationListSchema } from '../dto/serviceApplication'
import { transferListSchema } from '../dto/transfer'
import { createdUserResultSchema, managedUsersListSchema, pendingRegistrationListSchema } from '../dto/user'
import { prayerListSchema } from '../dto/prayer'
import { renunganListSchema } from '../dto/renungan'
import { growthSchema, invitationsSchema, journeySchema } from '../dto/me'
import { toCareGroupDetail, toCareGroupStatistics } from '../mappers/careGroupMapper'
import { toAnnouncement, toEvent, toMateri, toPrayer, toRenungan } from '../mappers/contentMapper'
import { toAppMeta } from '../mappers/metaMapper'
import { toPelayananCheckin, toServiceApplication, toTransferRequest } from '../mappers/moduleMapper'
import { toCreatedUserResult, toManagedUser, toPendingRegistration } from '../mappers/userMapper'
import { toMyGrowth, toMyJourney } from '../mappers/meMapper'

const summary = {
  id: 'cg1',
  code: '0101',
  name: 'Care Group "Kasih Setia"',
  quote: 'Q',
  description: 'D',
  category: 'Komunitas Persekutuan',
  leaderId: 'm1',
  leaderName: 'Andra Wijaya',
  coachId: 'u_coach',
  coachName: 'Pdt. Yohanes',
  meetingDay: 'Rabu',
  meetingTime: '19:00',
  meetingLocation: 'Rumah',
  frequency: '2x per bulan',
  memberCount: 7,
  capacity: { color: 'good', label: 'Anggota cukup' },
}

const tierStats = {
  totalAllTime: 3,
  currentTier: null,
  nextTier: { id: 'mulai', label: 'Mulai Berakar', color: 'coklat', windowDays: 30, threshold: 25 },
  nextTierCount: 3,
}

describe('data DTO + mappers', () => {
  it('maps care group detail and keeps leader contact + lock flag', () => {
    const dto = careGroupDetailSchema.parse({
      ...summary,
      pengurusJobdesk: ['Job A'],
      members: [
        { id: 'm1', name: 'Andra', initials: 'A', role: 'Leader', birthDate: '08-20', phone: '0812' },
        { id: 'm2', name: 'Bunga', initials: 'B', role: 'Anggota', birthDate: '08-25' },
      ],
      meetings: [
        {
          id: 'mt1',
          date: '2026-07-16',
          topic: 'Bersekutu',
          description: '',
          attendance: { m1: true, m2: false },
          attendanceNotes: { m2: 'Sakit' },
          locked: true,
        },
      ],
      activityPhotos: [{ id: 'ap1', caption: 'Kegiatan', url: '/api/v1/uploads/x.jpg', date: '2026-08-01' }],
      avgAttendance: { pct: 81, color: 'good' },
    })
    const mapped = toCareGroupDetail(dto)
    expect(mapped.memberCount).toBe(7)
    expect(mapped.members[0]?.phone).toBe('0812')
    expect(mapped.members[1]?.phone).toBeUndefined()
    expect(mapped.meetings[0]?.locked).toBe(true)
    expect(mapped.activityPhotos[0]?.url).toBe('/api/v1/uploads/x.jpg')
    expect(toCareGroupDetail(careGroupDetailSchema.parse({ ...dto, members: [] })).members).toEqual([])
  })

  it('validates care-group statistics and maps tier coverage', () => {
    const parsed = careGroupStatisticsSchema.parse({
      groups: [{ id: 'cg1', name: 'CG', memberCount: 7, averageAttendancePct: 81 }],
      totalMembers: 7,
      avgAttendancePct: 81,
      perGroupAttendance: [{ id: 'cg1', name: 'CG', pct: 81 }],
      bertumbuh: { eligible: 7, atLeastOne: 2, counts: { mulai: 2 } },
      beranting: { eligible: 7, atLeastOne: 1, counts: { mulai: 1 } },
      berakar: { eligible: 2, atLeastOne: 1, counts: { coklat: 1 } },
      membersWithAccount: 2,
    })
    expect(toCareGroupStatistics(parsed).bertumbuh.atLeastOne).toBe(2)
  })

  it('validates summary shape', () => {
    expect(careGroupSummarySchema.parse(summary).memberCount).toBe(7)
  })

  it('maps meta response', () => {
    const parsed = appMetaSchema.parse({
      today: '2026-08-13',
      roleLabels: { jemaat: 'Anggota', admin: 'Ketua Komsel', coach: 'Coach', super_admin: 'Super Admin' },
      journeyStages: [{ id: 'newcomer', label: 'New Comer' }],
      membershipAttendanceThreshold: 4,
      growthMilestones: [{ id: 'first', label: 'First Coaching' }],
      careGroupCategories: ['Komunitas Persekutuan'],
      careGroupCategoryCodes: {
        'Komunitas Persekutuan': '01',
        'Komunitas Kegiatan': '02',
        'Komunitas Badan Pelayanan': '03',
        'Komunitas Lainnya': '04',
      },
      cgMinMembers: 4,
      cgMaxMembers: 15,
      cgGeneralInfo: {
        definition: 'D',
        capacityRule: 'C',
        namingRule: 'N',
        registrationSteps: ['1'],
        trainingScheduleNote: 'T',
      },
      cgRoleJobdesk: [{ role: 'Anggota', desc: 'D' }],
      defaultPengurusJobdesk: ['A'],
      memberRoles: ['Anggota'],
      cgGrowthTiers: [],
      invitationTiers: [],
      readingTiers: [],
      roleProgressionStages: [{ id: 'member', label: 'Member' }],
      cgRoleToStageId: {
        'Anggota Baru': 'member',
        Anggota: 'aktif',
        'Pengurus CG': 'melayani',
        'Calon Leader': 'calon',
        'Kandidat Leader': 'kandidat',
        Leader: 'leader',
      },
      faithfulJourneys: [
        { id: 'rooted', emoji: '🌱', name: 'N', en: 'E', kesan: 'K', source: 'S' },
      ],
      sdaRoles: [{ id: 'greeter', name: 'Greeter', color: 'brand', desc: 'D' }],
      pelayananRoles: [],
      presensiPelayananGroups: [{ group: 'Ibadah', items: ['Ibadah KBU'] }],
      presensiPelayananList: ['Ibadah KBU'],
      eventCategories: ['Ibadah'],
      prayerCategories: ['Kesehatan'],
      churchContacts: [{ name: 'A', role: 'R', phone: 'P' }],
    })
    expect(toAppMeta(parsed).today).toBe('2026-08-13')
    expect(toAppMeta(parsed).cgMinMembers).toBe(4)
  })

  it('maps events, announcements, and materi', () => {
    const event = eventsSchema.parse([
      {
        id: 'e1',
        date: '2026-08-20',
        time: '19:00',
        title: 'Coaching',
        category: 'Coaching',
        location: 'Ruang 1',
        note: '',
        milestoneId: 'first',
        meetingId: null,
        createdById: 'u_coach',
      },
    ])[0]
    expect(event && toEvent(event).milestoneId).toBe('first')
    expect(event && toEvent(event).note).toBeUndefined()

    const announcement = announcementsSchema.parse([
      {
        id: 'a1',
        date: '2026-08-10',
        title: 'Pengumuman',
        body: 'Isi',
        images: [{ id: 'img1', caption: 'Foto', url: '/api/v1/uploads/x.jpg' }],
      },
    ])[0]
    expect(announcement && toAnnouncement(announcement).images[0]?.url).toBe('/api/v1/uploads/x.jpg')

    const materi = materiListSchema.parse([
      {
        id: 'mat1',
        week: 'Minggu 1',
        title: 'Judul',
        verse: 'Yohanes 3:16',
        summary: 'Ringkasan',
        questions: ['Q1', 'Q2'],
        createdAt: '2026-08-01T00:00:00.000Z',
        updatedAt: '2026-08-01T00:00:00.000Z',
      },
    ])[0]
    expect(materi && toMateri(materi).questions).toEqual(['Q1', 'Q2'])
  })

  it('maps renungan and prayers with per-user flags', () => {
    const renungan = renunganListSchema.parse([
      {
        id: 'rh1',
        date: '2026-08-13',
        title: 'Setia',
        verse: 'Lukas 16:10',
        verseText: 'Ayat',
        image: { caption: 'Ilustrasi', url: '/api/v1/uploads/r.jpg' },
        text: ['Paragraf 1'],
        audioLabel: 'Dengarkan',
        prayerGuide: 'Doa',
        likes: 8,
        comments: [{ id: 'c1', userId: null, memberName: 'Bunga', text: 'Amin', date: '2026-08-13' }],
        likedByMe: true,
        read: false,
      },
    ])[0]
    expect(renungan && toRenungan(renungan)).toMatchObject({ likedByMe: true, read: false, likes: 8 })
    expect(renungan && toRenungan(renungan).image.url).toBe('/api/v1/uploads/r.jpg')

    const prayer = prayerListSchema.parse([
      {
        id: 'p1',
        name: 'Anonim',
        text: 'Doa',
        category: 'Kesehatan',
        prayedCount: 3,
        date: '2026-08-09',
        careGroupId: null,
        isAnonymous: true,
        prayedByMe: true,
      },
    ])[0]
    expect(prayer && toPrayer(prayer)).toMatchObject({ prayedByMe: true, prayedCount: 3, isAnonymous: true })
  })

  it('maps transfer, service application, and pelayanan DTOs', () => {
    const transfer = transferListSchema.parse([
      {
        id: 'tr1',
        memberId: 'm4',
        memberName: 'Dinda',
        fromGroupId: 'cg1',
        fromGroupName: 'Kasih Setia',
        toGroupId: 'cg2',
        toGroupName: 'Sukacita',
        reason: 'Pindah',
        requestedBy: 'Andra',
        date: '2026-08-13',
        status: 'menunggu',
      },
    ])[0]
    expect(transfer && toTransferRequest(transfer).status).toBe('menunggu')

    const application = serviceApplicationListSchema.parse([
      {
        id: 'sa1',
        memberId: 'm3',
        memberName: 'Calvin',
        careGroupId: 'cg1',
        careGroupName: 'Kasih Setia',
        roleId: 'greeter',
        roleName: 'Greeter',
        reason: 'Alasan',
        availability: 'Minggu pagi',
        date: '2026-08-13',
        reviewed: false,
      },
    ])[0]
    expect(application && toServiceApplication(application).roleId).toBe('greeter')

    const checkin = pelayananCheckinListSchema.parse([
      {
        id: 'pc1',
        memberId: 'm3',
        memberName: 'Calvin',
        careGroupId: 'cg1',
        careGroupName: 'Kasih Setia',
        roleName: 'Usher',
        date: '2026-08-09',
        note: null,
      },
    ])[0]
    expect(checkin && toPelayananCheckin(checkin).note).toBeUndefined()
  })

  it('maps managed users, pending registrations, and created-user result', () => {
    const users = managedUsersListSchema.parse([
      {
        id: 'u1',
        role: 'jemaat',
        name: 'Nina',
        initials: 'N',
        phone: '0813',
        journeyStageId: 'newcomer',
        careGroupId: 'cg1',
        memberId: 'm9',
        isActive: true,
        createdAt: '2026-08-01T00:00:00.000Z',
      },
    ])
    expect(toManagedUser(users[0]!).isActive).toBe(true)
    const pending = pendingRegistrationListSchema.parse([
      { id: 'pend1', name: 'Rina', phone: '0812', date: '2026-08-11' },
    ])
    expect(toPendingRegistration(pending[0]!).name).toBe('Rina')
    const created = createdUserResultSchema.parse({
      user: {
        id: 'u2',
        role: 'admin',
        name: 'Leader Baru',
        initials: 'LB',
        phone: '0813',
        journeyStageId: 'leader',
        careGroupId: null,
        memberId: null,
      },
      temporaryPassword: 'abc12345',
    })
    expect(toCreatedUserResult(created)).toMatchObject({ temporaryPassword: 'abc12345' })
  })

  it('maps me journey/growth/invitations', () => {
    const journey = journeySchema.parse({
      rooted: { stats: tierStats, pct: 12, meta: 'Belum dimulai · 3/25 hari', total: 3 },
      branching: { stats: tierStats, pct: 0, meta: 'Belum dimulai · 0/2 orang', total: 0 },
      growing: { stats: tierStats, pct: 0, meta: 'Belum dimulai · 0/4 kali hadir', total: 0 },
      fruitful: { stageIndex: 1, pct: 20, meta: 'Tahap 2 dari 6 · Member Aktif' },
    })
    expect(toMyJourney(journey).fruitful.stageIndex).toBe(1)
    const growth = growthSchema.parse({
      milestones: [{ id: 'first', label: 'First Coaching' }],
      growthDates: { first: '2025-02-04', second: null },
      otherTrainings: [{ id: 'ot1', name: 'Training', date: null }],
    })
    expect(toMyGrowth(growth).growthDates.first).toBe('2025-02-04')
    expect(toMyGrowth(growth).otherTrainings[0]?.date).toBeNull()
    expect(
      invitationsSchema.parse([{ id: 'i1', memberId: 'm1', careGroupId: 'cg1', invitedName: 'Teman', date: '2026-08-01' }]),
    ).toHaveLength(1)
  })
})
