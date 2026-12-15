import { selectAllUsers, selectUser } from '@/domain/logic'
import { createInitialState } from '../initialState'
import { SCHEMA_VERSION, deserialize, migrate, serialize } from '../persistence'
import { execute, makeEnv, reduce, type Action, type ArgsOf, type HandlerName, type ResultOf } from '../reducer'
import type { DomainState } from '@/domain/types'

const FAKE_CREDENTIAL = { v: 1, salt: 'salt', hash: 'opaque-hash', iterations: 1 }
let tick = 1_800_000_000_000
/** Applies a command to a state and returns both next state and result. */
function run<K extends HandlerName>(state: DomainState, type: K, ...args: ArgsOf<K>): { state: DomainState; result: ResultOf<K> } {
  const env = makeEnv({ now: tick++, nonce: 'x', password: 'pw123456', credential: FAKE_CREDENTIAL })
  const action = { type, args, env } as unknown as Action
  const out = execute(state, action)
  return { state: out.state, result: out.result as ResultOf<K> }
}

const fresh = () => createInitialState()

describe('login / logout', () => {
  it('records who is signed in (credentials are verified by platform/auth) and signs out again', () => {
    let s = fresh()
    expect(run(s, 'signIn', 'nope').result).toBe(false)
    const ok = run(s, 'signIn', 'u_jemaat')
    expect(ok.result).toBe(true)
    s = ok.state
    expect(selectUser(s)).toMatchObject({ id: 'u_jemaat', name: 'Calvin Tanto', memberId: 'm3' })
    expect(selectUser(run(s, 'logout').state)).toBeNull()
  })
})

describe('registration', () => {
  it('queues a pending registration, rejecting duplicates', () => {
    let s = fresh()
    const r = run(s, 'registerUser', { name: ' Budi ', phone: '0899-1234-567' })
    expect(r.result).toEqual({ ok: true, pending: true })
    s = r.state
    expect(s.pendingRegistrations).toHaveLength(3)
    expect(s.pendingRegistrations[2]).toMatchObject({ name: 'Budi', phone: '08991234567', date: '2026-08-13' })
    expect(run(s, 'registerUser', { name: 'Xy', phone: '+62 899 1234 567' }).result).toMatchObject({ ok: false })
    expect(run(s, 'registerUser', { name: 'Xy', phone: '+62 812-1111-2222' }).result).toMatchObject({
      ok: false,
      error: 'Nomor WA ini sudah terdaftar. Silakan masuk.',
    })
  })

  it('approval creates an account + member in the chosen CG and removes the pending entry', () => {
    const s = fresh()
    expect(run(s, 'approvePendingRegistration', 'pend1', null).result).toMatchObject({ ok: false })
    expect(run(s, 'approvePendingRegistration', 'nope', 'cg1').result).toMatchObject({ ok: false })
    const out = run(s, 'approvePendingRegistration', 'pend1', 'cg2')
    expect(out.result).toMatchObject({ ok: true, password: 'pw123456' })
    expect(out.state.pendingRegistrations.map((p) => p.id)).toEqual(['pend2'])
    const acct = selectAllUsers(out.state).find((u) => u.phone === '081270001122')
    expect(acct).toMatchObject({ role: 'jemaat', journeyStageId: 'newcomer', careGroupId: 'cg2', initials: 'RW' })
    const cg2 = out.state.careGroups.find((g) => g.id === 'cg2')!
    expect(cg2.members.find((m) => m.id === acct!.memberId)).toMatchObject({ name: 'Rina Wijayanti', role: 'Anggota Baru' })
    // only the hash is stored — never the one-time password
    const stored = out.state.registeredUsers.find((u) => u.phone === '081270001122')!
    expect(stored.credential).toEqual(FAKE_CREDENTIAL)
    expect(JSON.stringify(out.state)).not.toContain('pw123456')
  })

  it('rejecting drops the pending entry only', () => {
    const out = run(fresh(), 'rejectPendingRegistration', 'pend2')
    expect(out.state.pendingRegistrations.map((p) => p.id)).toEqual(['pend1'])
    expect(out.state.registeredUsers).toHaveLength(0)
  })
})

describe('promotion', () => {
  it('steps one role at a time; Kandidat Leader grants an admin account', () => {
    let s = fresh()
    // m2 Bunga is already Pengurus CG -> Calon Leader -> Kandidat Leader
    let r = run(s, 'promoteMember', 'cg1', 'm2')
    expect(r.result).toEqual({ ok: true, newRole: 'Calon Leader', grant: null })
    s = r.state
    r = run(s, 'promoteMember', 'cg1', 'm2')
    expect(r.result).toEqual({ ok: true, newRole: 'Kandidat Leader', grant: { alreadyHadAccount: false, password: 'pw123456' } })
    s = r.state
    const acct = selectAllUsers(s).find((u) => u.memberId === 'm2')
    expect(acct).toMatchObject({ role: 'admin', careGroupId: 'cg1', phone: '0813-2222-1111' })
    expect(run(s, 'promoteMember', 'cg1', 'm2').result).toMatchObject({ ok: false })
  })

  it('refuses to auto-upgrade a bundled demo account, and needs a phone for new accounts', () => {
    let s = fresh()
    // Calvin (demo jemaat account) -> Pengurus -> Calon -> Kandidat
    s = run(s, 'promoteMember', 'cg1', 'm3').state
    s = run(s, 'promoteMember', 'cg1', 'm3').state
    expect(run(s, 'promoteMember', 'cg1', 'm3').result).toEqual({
      ok: false,
      error: 'Akun demo bawaan tidak bisa diubah otomatis lewat sini.',
    })
    // member without phone
    const added = run(fresh(), 'addMemberToGroup', 'cg1', { name: 'Zed' })
    const zed = added.state.careGroups[0]!.members.at(-1)!
    let t = run(added.state, 'promoteMember', 'cg1', zed.id).state
    t = run(t, 'promoteMember', 'cg1', zed.id).state
    expect(run(t, 'promoteMember', 'cg1', zed.id).result).toMatchObject({ ok: false })
  })
})

describe('transfer flow', () => {
  function asLeader(): DomainState {
    return run(fresh(), 'signIn', 'u_ketua').state
  }

  it('leader requests, validates, and admin approves -> member moves with their account', () => {
    let s = asLeader()
    expect(run(s, 'requestMemberTransfer', { memberId: 'm4', toGroupId: 'cg1', reason: 'x' }).result).toMatchObject({
      ok: false,
      error: 'Care Group tujuan harus berbeda.',
    })
    const req = run(s, 'requestMemberTransfer', { memberId: 'm3', toGroupId: 'cg2', reason: ' pindah kuliah ' })
    expect(req.result).toEqual({ ok: true })
    s = req.state
    expect(s.transferRequests[0]).toMatchObject({ status: 'menunggu', memberName: 'Calvin Tanto', toGroupName: 'Care Group "Sukacita"', reason: 'pindah kuliah', requestedBy: 'Andra Wijaya' })
    expect(run(s, 'requestMemberTransfer', { memberId: 'm3', toGroupId: 'cg3', reason: '' }).result).toMatchObject({ ok: false })

    const id = s.transferRequests[0]!.id
    s = run(s, 'resolveTransferRequest', id, true).state
    expect(s.transferRequests[0]!.status).toBe('dipindahkan')
    expect(s.careGroups.find((g) => g.id === 'cg1')!.members.some((m) => m.id === 'm3')).toBe(false)
    expect(s.careGroups.find((g) => g.id === 'cg2')!.members.find((m) => m.id === 'm3')?.role).toBe('Anggota')
    expect(selectAllUsers(s).find((u) => u.id === 'u_jemaat')!.careGroupId).toBe('cg2')
    // resolving again is a no-op
    expect(run(s, 'resolveTransferRequest', id, false).state).toBe(s)
  })

  it('rejecting leaves the member in place; moving a leader clears the CG leader', () => {
    let s = asLeader()
    s = run(s, 'requestMemberTransfer', { memberId: 'm4', toGroupId: 'cg3', reason: 'r' }).state
    s = run(s, 'resolveTransferRequest', s.transferRequests[0]!.id, false).state
    expect(s.transferRequests[0]!.status).toBe('ditolak')
    expect(s.careGroups[0]!.members.some((m) => m.id === 'm4')).toBe(true)

    const moved = run(fresh(), 'moveMember', 'm1', 'cg1', 'cg3').state
    expect(moved.careGroups[0]).toMatchObject({ leaderId: null, leaderName: 'Belum ditentukan' })
  })
})

describe('other commands', () => {
  it('Temu Firman check-in is idempotent per day', () => {
    let s = run(fresh(), 'signIn', 'u_coach').state // coach
    s = run(s, 'markSaatTeduhDone').state
    const n = s.bibleReadingCheckins.length
    expect(run(s, 'markSaatTeduhDone').state.bibleReadingCheckins).toHaveLength(n)
    expect(s.bibleReadingCheckins.some((c) => c.userId === 'u_coach' && c.date === '2026-08-13')).toBe(true)
  })

  it('likes toggle and one comment per person', () => {
    let s = run(fresh(), 'signIn', 'u_jemaat').state
    s = run(s, 'toggleRenunganLike', 'rh1').state
    expect(s.renunganList[0]!.likes).toBe(9)
    s = run(s, 'toggleRenunganLike', 'rh1').state
    expect(s.renunganList[0]!.likes).toBe(8)
    s = run(s, 'addRenunganComment', 'rh1', ' Amin ').state
    s = run(s, 'addRenunganComment', 'rh1', 'lagi').state
    expect(s.renunganList[0]!.comments.map((c) => c.text)).toEqual(['Amin, menguatkan sekali pagi ini 🙏', 'Amin'])
  })

  it('prayFor counts once; addMeetingToGroup also adds a sorted Jadwal event', () => {
    let s = run(fresh(), 'prayFor', 'p1').state
    s = run(s, 'prayFor', 'p1').state
    expect(s.prayers[0]!.prayedCount).toBe(13)
    s = run(s, 'addMeetingToGroup', 'cg1', { date: '2026-08-14', topic: 'T' }).state
    expect(s.careGroups[0]!.meetings.at(-1)).toMatchObject({ topic: 'T', attendance: {} })
    const e = s.events.find((x) => x.title === 'Pertemuan Care Group "Kasih Setia"' && x.date === '2026-08-14')
    expect(e).toMatchObject({ time: '19:00', category: 'Care Group' })
    const dates = s.events.map((x) => x.date + x.time)
    expect(dates).toEqual([...dates].sort())
  })

  it('attendance toggle + note keep each other intact', () => {
    let s = run(fresh(), 'toggleAttendance', 'cg1', 'mt3', 'm1').state
    s = run(s, 'setAttendanceNote', 'cg1', 'mt3', 'm2', 'Sakit').state
    s = run(s, 'toggleAttendance', 'cg1', 'mt3', 'm1').state
    const m = s.careGroups[0]!.meetings.find((x) => x.id === 'mt3')!
    expect(m.attendance.m1).toBe(false)
    expect(m.attendanceNotes.m2).toBe('Sakit')
  })

  it('setCredential swaps the stored hash; updateProfile validates', () => {
    let s = run(fresh(), 'signIn', 'u_jemaat').state
    expect(run(s, 'setCredential', 'nope', FAKE_CREDENTIAL).result).toMatchObject({ ok: false })
    s = run(s, 'setCredential', 'u_jemaat', FAKE_CREDENTIAL).state
    expect(s.userOverrides.u_jemaat?.credential).toEqual(FAKE_CREDENTIAL)
    expect(run(s, 'updateProfile', { name: '  ' }).result).toEqual({ ok: false, error: 'Nama minimal 2 karakter.' })
    s = run(s, 'updateProfile', { name: 'Calvin Baru', address: 'A', university: 'U', birthDate: '08-25' }).state
    expect(selectUser(s)).toMatchObject({ name: 'Calvin Baru', initials: 'CB' })
    expect(s.careGroups[0]!.members.find((m) => m.id === 'm3')).toMatchObject({ name: 'Calvin Baru', address: 'A' })
  })

  it('setPengurusJobdesk splits lines; addMateri parses questions; coach assignment names the coach', () => {
    let s = run(fresh(), 'setPengurusJobdesk', 'cg1', 'a\n\n b \n').state
    expect(s.careGroups[0]!.pengurusJobdesk).toEqual(['a', 'b'])
    s = run(s, 'addMateri', { week: 'w', title: 't', verse: 'v', summary: 's', questions: 'q1\nq2' }).state
    expect(s.materi[0]!.questions).toEqual(['q1', 'q2'])
    s = run(s, 'setCareGroupCoach', 'cg3', 'u_coach').state
    expect(s.careGroups[2]).toMatchObject({ coachId: 'u_coach', coachName: 'Pdt. Yohanes Setiawan' })
    s = run(s, 'setCareGroupCoach', 'cg3', null).state
    expect(s.careGroups[2]).toMatchObject({ coachId: null, coachName: 'Belum ditentukan' })
  })

  it('addCareGroup builds a complete group with a KKNN code', () => {
    const s = run(fresh(), 'addCareGroup', {
      name: 'CG Baru', category: 'Komunitas Persekutuan', leaderName: 'Nina Sari',
      meetingDay: 'Senin', meetingTime: '19:00', meetingLocation: 'X', frequency: '2x per bulan',
    }).state
    const g = s.careGroups.at(-1)!
    expect(g.code).toBe('0102')
    expect(g.members[0]).toMatchObject({ name: 'Nina Sari', initials: 'NS', role: 'Leader' })
    expect(g.leaderId).toBe(g.members[0]!.id)
  })
})

describe('reset & purity', () => {
  it('reset restores seed data, keeps font scale and a demo session', () => {
    let s = run(fresh(), 'signIn', 'u_jemaat').state
    s = run(s, 'setFontScale', 1.2).state
    s = run(s, 'prayFor', 'p1').state
    const r = reduce(s, { type: '@reset' })
    expect(r.prayers[0]!.prayedCount).toBe(12)
    expect(r.fontScale).toBe(1.2)
    expect(r.authUserId).toBe('u_jemaat')
  })

  it('never mutates the previous state', () => {
    const s = fresh()
    const frozen = JSON.stringify(s)
    run(s, 'toggleAttendance', 'cg1', 'mt3', 'm1')
    run(s, 'moveMember', 'm1', 'cg1', 'cg2')
    expect(JSON.stringify(s)).toBe(frozen)
  })
})

describe('persistence', () => {
  it('round-trips and falls back to seed for corrupt/missing keys', () => {
    const s = { ...fresh(), fontScale: 1.4 }
    expect(deserialize(serialize(s))?.fontScale).toBe(1.4)
    expect(deserialize(null)).toBeNull()
    expect(deserialize('not json')).toBeNull()
    expect(deserialize(JSON.stringify({ version: SCHEMA_VERSION + 1, data: {} }))).toBeNull()
    const partial = deserialize(JSON.stringify({ version: SCHEMA_VERSION, data: { careGroups: 'oops', fontScale: 1.1 } }))
    expect(partial?.careGroups).toHaveLength(3)
    expect(partial?.fontScale).toBe(1.1)
    expect(partial?.events.length).toBeGreaterThan(0)
  })
})

describe('prayers: anonymity + Care Group', () => {
  const signedIn = (id: string) => run(fresh(), 'signIn', id).state

  it('is anonymous by default and never stores the author name', () => {
    const s = signedIn('u_jemaat')
    const r = run(s, 'addPrayer', { name: 'Calvin Tanto', text: '  Mohon doa  ', category: 'Syukur' })
    expect(r.result).toEqual({ ok: true })
    expect(r.state.prayers[0]).toMatchObject({ name: 'Anonim', isAnonymous: true, text: 'Mohon doa', careGroupId: 'cg1', prayedCount: 0 })
  })

  it('records the name (typed, else the account name) when sent non-anonymously', () => {
    const s = signedIn('u_jemaat')
    expect(run(s, 'addPrayer', { name: 'Calvin T.', text: 'x', category: 'Lainnya', isAnonymous: false }).state.prayers[0]).toMatchObject({ name: 'Calvin T.', isAnonymous: false })
    expect(run(s, 'addPrayer', { name: '  ', text: 'x', category: 'Lainnya', isAnonymous: false }).state.prayers[0]).toMatchObject({ name: 'Calvin Tanto', isAnonymous: false })
  })

  it('still validates the text', () => {
    expect(run(signedIn('u_jemaat'), 'addPrayer', { text: '   ', category: 'Lainnya' }).result).toMatchObject({ ok: false })
  })

  it('seed prayers carry the new optional fields', () => {
    expect(fresh().prayers.every((p) => typeof p.isAnonymous === 'boolean')).toBe(true)
  })
})

describe('schema v3 migration', () => {
  it('bumped the version', () => expect(SCHEMA_VERSION).toBe(3))

  it('upgrades v2 prayers: legacy "Anonim" entries become anonymous, others keep their name', () => {
    const migrated = migrate({ prayers: [{ id: 'a', name: 'Anonim' }, { id: 'b', name: 'Budi' }, { id: 'c', name: 'X', isAnonymous: false, careGroupId: 'cg2' }] }, 2)
    expect(migrated.prayers).toEqual([
      { id: 'a', name: 'Anonim', careGroupId: null, isAnonymous: true },
      { id: 'b', name: 'Budi', careGroupId: null, isAnonymous: false },
      { id: 'c', name: 'X', isAnonymous: false, careGroupId: 'cg2' },
    ])
  })

  it('a stored v2 payload still loads (no data loss) and gains the fields', () => {
    const v2 = JSON.stringify({ version: 2, savedAt: 0, data: { fontScale: 1.2, prayers: [{ id: 'p9', name: 'Anonim', text: 't', category: 'Lainnya', prayedCount: 1, date: '2026-08-01' }] } })
    const loaded = deserialize(v2)
    expect(loaded?.fontScale).toBe(1.2)
    expect(loaded?.prayers).toEqual([{ id: 'p9', name: 'Anonim', text: 't', category: 'Lainnya', prayedCount: 1, date: '2026-08-01', careGroupId: null, isAnonymous: true }])
  })

  it('v1 payloads and unknown/newer versions are still not loaded synchronously', () => {
    expect(deserialize(JSON.stringify({ version: 1, data: {} }))).toBeNull()
    expect(deserialize(JSON.stringify({ version: 99, data: {} }))).toBeNull()
  })
})
