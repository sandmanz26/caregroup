/**
 * Integration smoke test against a seeded database.
 * Usage: npm run smoke   (requires DATABASE_URL + JWT_SECRET env; destructive — run on a seeded test DB)
 */
import 'dotenv/config'
import assert from 'node:assert/strict'
import type { FastifyInstance } from 'fastify'
import { buildApp } from '../src/app.js'
import { prisma } from '../src/infra/prisma.js'

let app: FastifyInstance
let requestCount = 0

async function req<T = any>(
  method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE',
  url: string,
  opts: { token?: string; body?: unknown } = {},
): Promise<{ status: number; body: { data?: T; error?: { code: string; message: string; details?: unknown }; meta?: unknown } }> {
  requestCount++
  const response = await app.inject({
    method,
    url,
    headers: {
      ...(opts.token ? { authorization: `Bearer ${opts.token}` } : {}),
    },
    ...(opts.body !== undefined ? { payload: opts.body as object } : {}),
  })
  return { status: response.statusCode, body: response.json() }
}

async function login(phone: string, password = 'demo123'): Promise<{ token: string; refreshToken: string; user: any }> {
  const res = await req('POST', '/api/v1/auth/login', { body: { phone, password } })
  assert.equal(res.status, 200, `login ${phone}: ${JSON.stringify(res.body)}`)
  return {
    token: res.body.data.accessToken,
    refreshToken: res.body.data.refreshToken,
    user: res.body.data.user,
  }
}

async function main(): Promise<void> {
  app = await buildApp()
  await app.ready()

  // ── Health & meta ────────────────────────────────────────────────────────
  assert.equal((await req('GET', '/health')).status, 200)
  assert.equal((await req('GET', '/health/ready')).status, 200)
  const meta = await req('GET', '/api/v1/meta')
  assert.equal(meta.status, 200)
  assert.equal((meta.body.data as any).today, '2026-08-13')

  // ── Auth ─────────────────────────────────────────────────────────────────
  const calvin = await login('0812-1111-2222')
  const andra = await login('+62 812-3456-7890')
  const superAdmin = await login('0812-9999-0000')
  const coach = await login('0812-8888-3333')
  assert.equal(calvin.user.role, 'jemaat')
  assert.equal(andra.user.role, 'admin')
  assert.equal(superAdmin.user.role, 'super_admin')
  assert.equal(coach.user.role, 'coach')

  const me = await req('GET', '/api/v1/auth/me', { token: calvin.token })
  assert.equal(me.status, 200)
  assert.equal((me.body.data as any).name, 'Calvin Tanto')
  assert.equal((me.body.data as any).address, 'Jl. Kaliurang Km 6, Sleman')

  // Refresh rotation: old token can no longer be used, new one works.
  const refreshed = await req('POST', '/api/v1/auth/refresh', { body: { refreshToken: calvin.refreshToken } })
  assert.equal(refreshed.status, 200)
  const rotated = refreshed.body.data as any
  assert.ok(rotated.refreshToken && rotated.refreshToken !== calvin.refreshToken)
  const reuse = await req('POST', '/api/v1/auth/refresh', { body: { refreshToken: calvin.refreshToken } })
  assert.equal(reuse.status, 401)
  // Rotation revokes all sessions for reuse, so log Calvin in again for the rest of the smoke test.
  const calvinFresh = await login('0812-1111-2222')

  // ── RBAC & scoping ───────────────────────────────────────────────────────
  assert.equal((await req('GET', '/api/v1/auth/me')).status, 401)
  assert.equal((await req('GET', '/api/v1/prayers', { token: calvinFresh.token })).status, 403)
  assert.equal((await req('GET', '/api/v1/prayers', { token: andra.token })).status, 403)
  assert.equal((await req('GET', '/api/v1/events', { token: calvinFresh.token })).status, 200)
  assert.equal((await req('GET', '/api/v1/users', { token: andra.token })).status, 403)

  // ── Care groups ──────────────────────────────────────────────────────────
  const directory = await req('GET', '/api/v1/care-groups/directory', { token: calvinFresh.token })
  assert.equal(directory.status, 200)
  assert.equal((directory.body.data as any[]).length, 3)

  const calvinGroups = await req('GET', '/api/v1/care-groups', { token: calvinFresh.token })
  assert.equal((calvinGroups.body.data as any[]).length, 1)
  const coachGroups = await req('GET', '/api/v1/care-groups', { token: coach.token })
  assert.equal((coachGroups.body.data as any[]).length, 2)
  const allGroups = await req('GET', '/api/v1/care-groups', { token: superAdmin.token })
  assert.equal((allGroups.body.data as any[]).length, 3)

  const detailMember = await req('GET', '/api/v1/care-groups/cg1', { token: calvinFresh.token })
  assert.equal(detailMember.status, 200)
  const memberView = detailMember.body.data as any
  assert.equal(memberView.members.length, 7)
  assert.equal(memberView.meetings.length, 4)
  assert.equal(memberView.leaderName, 'Andra Wijaya')
  assert.equal(memberView.members.find((m: any) => m.id === 'm3').phone, undefined, 'jemaat must not see other members phone')
  assert.equal(memberView.members.find((m: any) => m.id === 'm1').phone, '0812-3456-7890', 'jemaat sees Leader phone for Contact Us')
  assert.equal(memberView.avgAttendance.pct, 81)
  assert.equal(memberView.members.find((m: any) => m.id === 'm3').birthDate, '08-25')

  const detailLeader = await req('GET', '/api/v1/care-groups/cg1', { token: andra.token })
  assert.equal((detailLeader.body.data as any).members.find((m: any) => m.id === 'm3').phone, '081211112222')
  // Coach of cg2 cannot view cg3; member cannot view another CG.
  assert.equal((await req('GET', '/api/v1/care-groups/cg3', { token: coach.token })).status, 403)
  const calvinOtherCg = await req('GET', '/api/v1/care-groups/cg2', { token: calvinFresh.token })
  assert.equal(calvinOtherCg.status, 403)

  // Leader adds a member + edits description/jobdesk.
  const added = await req('POST', '/api/v1/care-groups/cg1/members', {
    token: andra.token,
    body: { name: 'Smoke Test Member', phone: '+62 813-0000-0001', birthDate: '12-31' },
  })
  assert.equal(added.status, 201)
  const addedId = (added.body.data as any).id
  assert.equal((added.body.data as any).phone, '081300000001')

  const desc = await req('PUT', '/api/v1/care-groups/cg1/description', {
    token: andra.token,
    body: { description: 'CG yang bertumbuh bersama.' },
  })
  assert.equal(desc.status, 200)
  assert.equal((desc.body.data as any).description, 'CG yang bertumbuh bersama.')

  // Invalid birth date rejected.
  const badMember = await req('POST', '/api/v1/care-groups/cg1/members', {
    token: andra.token,
    body: { name: 'Bad Date', birthDate: '02-30' },
  })
  assert.equal(badMember.status, 400)

  // ── Meetings & attendance ────────────────────────────────────────────────
  // Meeting today (mt3) can be edited; past meeting (mt1) cannot.
  const editToday = await req('PATCH', '/api/v1/care-groups/cg1/meetings/mt3', {
    token: andra.token,
    body: { date: '2026-08-13', topic: 'Bertumbuh dalam Firman (edit)', description: 'Updated' },
  })
  assert.equal(editToday.status, 200)
  const editPast = await req('PATCH', '/api/v1/care-groups/cg1/meetings/mt1', {
    token: andra.token,
    body: { date: '2026-07-16', topic: 'Past edit' },
  })
  assert.equal(editPast.status, 409)
  assert.equal((editPast.body.error as any).code, 'MEETING_PAST')

  // Add a meeting → linked event appears; edit date → linked event follows (T6 fixed).
  const newMeeting = await req('POST', '/api/v1/care-groups/cg1/meetings', {
    token: andra.token,
    body: { date: '2026-08-20', topic: 'Pertemuan Uji', description: 'Smoke' },
  })
  assert.equal(newMeeting.status, 201)
  const newMeetingId = (newMeeting.body.data as any).id
  const eventsAfter = await req('GET', '/api/v1/events?category=Care%20Group', { token: andra.token })
  const linkedEvent = (eventsAfter.body.data as any[]).find((e) => e.meetingId === newMeetingId)
  assert.ok(linkedEvent, 'event must be linked to the new meeting')
  assert.equal(linkedEvent.date, '2026-08-20')
  const updatedMeeting = await req('PATCH', `/api/v1/care-groups/cg1/meetings/${newMeetingId}`, {
    token: andra.token,
    body: { date: '2026-08-21', topic: 'Pertemuan Uji 2' },
  })
  assert.equal(updatedMeeting.status, 200)
  const eventsAfter2 = await req('GET', '/api/v1/events?category=Care%20Group', { token: andra.token })
  const linkedEvent2 = (eventsAfter2.body.data as any[]).find((e) => e.meetingId === newMeetingId)
  assert.equal(linkedEvent2.date, '2026-08-21')

  // Attendance: editable meeting (mt5, 4 days ago) vs locked meeting (mt1, 28 days ago).
  const attendanceOk = await req('PATCH', '/api/v1/care-groups/cg1/meetings/mt5/attendance/m6', {
    token: andra.token,
    body: { present: true },
  })
  assert.equal(attendanceOk.status, 200)
  assert.equal((attendanceOk.body.data as any).present, true)
  const attendanceNote = await req('PATCH', '/api/v1/care-groups/cg1/meetings/mt5/attendance/m7', {
    token: andra.token,
    body: { present: false, note: 'Sakit' },
  })
  assert.equal((attendanceNote.body.data as any).note, 'Sakit')
  const attendanceLocked = await req('PATCH', '/api/v1/care-groups/cg1/meetings/mt1/attendance/m1', {
    token: andra.token,
    body: { present: false },
  })
  assert.equal(attendanceLocked.status, 409)
  assert.equal((attendanceLocked.body.error as any).code, 'ATTENDANCE_LOCKED')

  // ── Transfers & promotion ────────────────────────────────────────────────
  const transfer = await req('POST', '/api/v1/transfer-requests', {
    token: andra.token,
    body: { memberId: 'm4', toGroupId: 'cg2', reason: 'Pindah domisili' },
  })
  assert.equal(transfer.status, 201)
  const transferId = (transfer.body.data as any).id
  assert.equal((await req('GET', '/api/v1/transfer-requests', { token: andra.token })).status, 200)
  const ownTransfers = await req('GET', '/api/v1/transfer-requests/me', { token: calvinFresh.token })
  assert.equal(ownTransfers.status, 200)
  assert.ok(Array.isArray(ownTransfers.body.data))
  const resolved = await req('PATCH', `/api/v1/transfer-requests/${transferId}`, {
    token: superAdmin.token,
    body: { approve: true },
  })
  assert.equal(resolved.status, 200)
  assert.equal((resolved.body.data as any).status, 'dipindahkan')
  const cg2After = await req('GET', '/api/v1/care-groups/cg2', { token: superAdmin.token })
  assert.ok((cg2After.body.data as any).members.some((m: any) => m.id === 'm4'))

  // Promotion → Kandidat Leader creates a login account with a one-time password.
  const p1 = await req('POST', '/api/v1/care-groups/cg1/members/m6/promote', { token: andra.token })
  assert.equal(p1.status, 200)
  assert.equal((p1.body.data as any).newRole, 'Pengurus CG')
  const p2 = await req('POST', '/api/v1/care-groups/cg1/members/m6/promote', { token: andra.token })
  assert.equal((p2.body.data as any).newRole, 'Calon Leader')
  const p3 = await req('POST', '/api/v1/care-groups/cg1/members/m6/promote', { token: andra.token })
  assert.equal(p3.status, 200)
  assert.equal((p3.body.data as any).newRole, 'Kandidat Leader')
  assert.equal((p3.body.data as any).grant.alreadyHadAccount, false)
  const tempPassword = (p3.body.data as any).grant.password as string
  assert.ok(tempPassword)
  const newAdminLogin = await req('POST', '/api/v1/auth/login', {
    body: { phone: '0812-7777-8888', password: tempPassword },
  })
  assert.equal(newAdminLogin.status, 200)
  assert.equal((newAdminLogin.body.data as any).user.role, 'admin')

  // ── Renungan ─────────────────────────────────────────────────────────────
  const renungan = await req('GET', '/api/v1/renungan', { token: calvinFresh.token })
  assert.equal(renungan.status, 200)
  assert.equal((renungan.body.data as any[]).length, 3)
  assert.equal((renungan.body.data as any)[0].title, 'Setia dalam Perkara Kecil')
  const likeToggle = await req('POST', '/api/v1/renungan/rh1/like', { token: calvinFresh.token })
  assert.equal(likeToggle.status, 200)
  assert.equal((likeToggle.body.data as any).liked, true)
  const likeToggleOff = await req('POST', '/api/v1/renungan/rh1/like', { token: calvinFresh.token })
  assert.equal((likeToggleOff.body.data as any).liked, false)
  const comment = await req('POST', '/api/v1/renungan/rh1/comments', {
    token: calvinFresh.token,
    body: { text: 'Komentar uji' },
  })
  assert.equal(comment.status, 201)
  assert.equal(
    (await req('POST', '/api/v1/renungan/rh1/comments', { token: calvinFresh.token, body: { text: 'Dua' } })).status,
    409,
  )
  const checkin = await req('POST', '/api/v1/renungan/rh1/checkin', { token: superAdmin.token })
  assert.equal(checkin.status, 200)
  assert.equal((checkin.body.data as any).alreadyDone, false)
  const checkinAgain = await req('POST', '/api/v1/renungan/rh1/checkin', { token: superAdmin.token })
  assert.equal((checkinAgain.body.data as any).alreadyDone, true)
  const checkinPast = await req('POST', '/api/v1/renungan/rh2/checkin', { token: superAdmin.token })
  assert.equal(checkinPast.status, 400)

  // ── Prayers (anonymous by default, idempotent pray) ──────────────────────
  const prayers = await req('GET', '/api/v1/prayers', { token: superAdmin.token })
  assert.equal(prayers.status, 200)
  assert.equal((prayers.body.data as any[]).length, 4)
  const newPrayer = await req('POST', '/api/v1/prayers', {
    token: coach.token,
    body: { text: 'Doa uji smoke', category: 'Lainnya' },
  })
  assert.equal(newPrayer.status, 201)
  assert.equal((newPrayer.body.data as any).name, 'Anonim')
  assert.equal((newPrayer.body.data as any).isAnonymous, true)
  const prayerId = (newPrayer.body.data as any).id
  const pray1 = await req('POST', `/api/v1/prayers/${prayerId}/pray`, { token: superAdmin.token })
  assert.equal((pray1.body.data as any).prayedCount, 1)
  const pray2 = await req('POST', `/api/v1/prayers/${prayerId}/pray`, { token: superAdmin.token })
  assert.equal((pray2.body.data as any).prayedCount, 1)

  // ── Pelayanan & recap ────────────────────────────────────────────────────
  const myCheckins = await req('GET', '/api/v1/pelayanan/checkins/me', { token: calvinFresh.token })
  assert.equal(myCheckins.status, 200)
  assert.equal((myCheckins.body.data as any[]).length, 1)
  const futureCheckin = await req('POST', '/api/v1/pelayanan/checkins', {
    token: calvinFresh.token,
    body: { roleName: 'Usher', date: '2026-08-20' },
  })
  assert.equal(futureCheckin.status, 400)
  const badRole = await req('POST', '/api/v1/pelayanan/checkins', {
    token: calvinFresh.token,
    body: { roleName: 'Bukan Bidang' },
  })
  assert.equal(badRole.status, 400)
  const newCheckin = await req('POST', '/api/v1/pelayanan/checkins', {
    token: calvinFresh.token,
    body: { roleName: 'Multimedia', date: '2026-08-13', note: 'Smoke' },
  })
  assert.equal(newCheckin.status, 201)
  const recap = await req('GET', '/api/v1/pelayanan/recap', { token: superAdmin.token })
  assert.equal(recap.status, 200)
  const usherRecap = (recap.body.data as any[]).find((r) => r.roleName === 'Usher')
  assert.equal(usherRecap.memberCount, 3)

  // ── Service applications ─────────────────────────────────────────────────
  const apply = await req('POST', '/api/v1/service-applications', {
    token: calvinFresh.token,
    body: { roleId: 'greeter', reason: 'Ingin melayani', availability: 'Minggu pagi' },
  })
  assert.equal(apply.status, 201)
  const applyId = (apply.body.data as any).id
  const appsLeader = await req('GET', '/api/v1/service-applications', { token: andra.token })
  assert.equal(appsLeader.status, 200)
  assert.ok((appsLeader.body.data as any[]).some((a) => a.id === applyId))
  const review = await req('PATCH', `/api/v1/service-applications/${applyId}/reviewed`, {
    token: andra.token,
    body: { reviewed: true },
  })
  assert.equal(review.status, 200)
  assert.equal((review.body.data as any).reviewed, true)

  // ── Journey, growth, invitations ─────────────────────────────────────────
  const journey = await req('GET', '/api/v1/me/journey', { token: calvinFresh.token })
  assert.equal(journey.status, 200)
  // Calvin has 5 consecutive seed reading days (today included); the smoke test's check-in was by Super Admin.
  assert.equal((journey.body.data as any).rooted.meta, 'Belum dimulai · 5/25 hari')
  assert.equal((journey.body.data as any).fruitful.meta, 'Tahap 2 dari 6 · Member Aktif')

  const growth = await req('GET', '/api/v1/me/growth', { token: andra.token })
  assert.equal(growth.status, 200)
  assert.equal((growth.body.data as any).growthDates.first, '2025-02-04')
  const invitation = await req('POST', '/api/v1/me/invitations', {
    token: andra.token,
    body: { invitedName: 'Teman Baru' },
  })
  assert.equal(invitation.status, 201)

  // ── Statistics ───────────────────────────────────────────────────────────
  const stats = await req('GET', '/api/v1/care-groups/statistics', { token: andra.token })
  assert.equal(stats.status, 200)
  assert.equal((stats.body.data as any).groups.length, 1)
  assert.ok((stats.body.data as any).bertumbuh.eligible > 0)
  assert.equal((await req('GET', '/api/v1/care-groups/statistics', { token: calvinFresh.token })).status, 403)

  // ── Users management & pending registration ──────────────────────────────
  const users = await req('GET', '/api/v1/users', { token: superAdmin.token })
  assert.equal(users.status, 200)
  const pending = await req('GET', '/api/v1/users/pending-registrations', { token: superAdmin.token })
  assert.equal((pending.body.data as any[]).length, 2)
  const approve = await req('POST', '/api/v1/users/pending-registrations/pend1/approve', {
    token: superAdmin.token,
    body: { careGroupId: 'cg1' },
  })
  assert.equal(approve.status, 201)
  assert.ok((approve.body.data as any).temporaryPassword)
  const rejected = await req('DELETE', '/api/v1/users/pending-registrations/pend2', { token: superAdmin.token })
  assert.equal(rejected.status, 200)

  const register = await req('POST', '/api/v1/auth/register', {
    body: { name: 'Pendaftar Smoke', phone: '0819-0000-1111' },
  })
  assert.equal(register.status, 201)

  // ── Events role rules ────────────────────────────────────────────────────
  const coachBadEvent = await req('POST', '/api/v1/events', {
    token: coach.token,
    body: { title: 'Event salah', date: '2026-09-01', category: 'Ibadah' },
  })
  assert.equal(coachBadEvent.status, 403)
  const coachEvent = await req('POST', '/api/v1/events', {
    token: coach.token,
    body: { title: 'Pembinaan Leader', date: '2026-09-01', time: '19:00', category: 'Coaching', location: 'Ruang 1' },
  })
  assert.equal(coachEvent.status, 201)
  const leaderBadEvent = await req('POST', '/api/v1/events', {
    token: andra.token,
    body: { title: 'Event salah', date: '2026-09-01', category: 'Training' },
  })
  assert.equal(leaderBadEvent.status, 403)
  const leaderEvent = await req('POST', '/api/v1/events', {
    token: andra.token,
    body: { title: 'Makan bersama CG', date: '2026-09-02', time: '12:00', category: 'Acara Khusus' },
  })
  assert.equal(leaderEvent.status, 201)

  // ── Offline-first sync (idempotent push + snapshot pull) ────────────────
  const syncPull = await req('GET', '/api/v1/sync/pull', { token: calvinFresh.token })
  assert.equal(syncPull.status, 200)
  const syncSnapshot = syncPull.body.data as any
  assert.ok(syncSnapshot.cursor)
  assert.equal(syncSnapshot.changes[0].type, 'snapshot')
  assert.ok(syncSnapshot.changes[0].data.events.length > 0)
  const syncEntries = [
    {
      id: 'smoke-sync-1',
      action: 'checkInPelayanan',
      args: [{ roleName: 'Usher', date: '2026-08-13', note: 'Sync smoke' }],
      at: Date.now(),
    },
  ]
  const pushed = await req('POST', '/api/v1/sync/push', { token: calvinFresh.token, body: { entries: syncEntries } })
  assert.equal(pushed.status, 200)
  const pushedData = pushed.body.data as any
  assert.equal(pushedData.acks[0].ok, true)
  const replayed = await req('POST', '/api/v1/sync/push', { token: calvinFresh.token, body: { entries: syncEntries } })
  assert.equal(replayed.status, 200)
  assert.equal((replayed.body.data as any).acks[0].ok, true)
  const myCheckinsAfterSync = await req('GET', '/api/v1/pelayanan/checkins/me', { token: calvinFresh.token })
  assert.equal((myCheckinsAfterSync.body.data as any[]).filter((c) => c.note === 'Sync smoke').length, 1)
  const syncPullAgain = await req('GET', `/api/v1/sync/pull?since=${encodeURIComponent(pushedData.cursor)}`, {
    token: calvinFresh.token,
  })
  assert.equal(syncPullAgain.status, 200)
  assert.equal((syncPullAgain.body.data as any).changes.length, 0)

  // ── Login throttle: 5 wrong attempts → 429 lockout ───────────────────────
  const phone = '0812-1111-2222'
  for (let i = 1; i <= 4; i++) {
    const res = await req('POST', '/api/v1/auth/login', { body: { phone, password: 'salah-terus' } })
    assert.equal(res.status, 401, `attempt ${i}`)
  }
  const locked = await req('POST', '/api/v1/auth/login', { body: { phone, password: 'salah-terus' } })
  assert.equal(locked.status, 429)
  assert.equal((locked.body.error as any).code, 'LOGIN_LOCKED')
  assert.ok((locked.body.error as any).details.retryAfterSec > 0)

  console.log(`SMOKE TEST OK — ${requestCount} request, semua assertion lulus.`)
}

main()
  .catch((error) => {
    console.error('SMOKE TEST GAGAL:', error)
    process.exitCode = 1
  })
  .finally(async () => {
    await app?.close()
    await prisma.$disconnect()
  })
