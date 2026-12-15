// State management choice: React context + useReducer (no extra dependency). The reducer is a pure
// function over `DomainState`; every business command lives in `handlers` as a pure function
// `(state, env, ...args) => { state, result }`. That keeps return values (e.g. `{ ok, error }`,
// generated passwords) available synchronously to screens, while the reducer stays deterministic:
// everything impure (clock, random ids, generated passwords) arrives through `env`, created at the
// dispatch site and stored in the action.
import { careGroupCategoryCodes, demoUsers } from '@/domain/data/seed'
import { nextPromotionRole } from '@/domain/logic/promotion'
import { initialsOf, selectAllUsers, selectMyCareGroup, selectUser } from '@/domain/logic/selectors'
import { TODAY } from '@/domain/logic/date'
import {
  LIMITS,
  clampText,
  samePhone,
  validateBirthDate,
  validateName,
  validatePhone,
  validateText,
} from '@/domain/validation'
import { randomString } from '@/platform/random'
import type {
  CareGroup,
  CareGroupCategory,
  DomainState,
  EventCategory,
  Event,
  MemberRole,
  MilestoneId,
  PasswordCredential,
  PrayerCategory,
  Result,
  Role,
  SdaRoleId,
  StoredAccount,
} from '@/domain/types'
import { createInitialState } from './initialState'

/** Impure inputs for a command, captured once at dispatch so the reducer stays pure. */
export interface Env {
  now: number
  /** Short random suffix keeping ids unique within the same millisecond. */
  nonce: string
  /**
   * One-time plaintext password for an account the command may create. It is only echoed back to the
   * caller (to show once) and NEVER stored — only `credential` (its salted hash) is persisted.
   * Supplied by the provider's async create paths; empty for every other command.
   */
  password: string
  /** Salted hash of `password` (computed asynchronously before dispatch). */
  credential?: PasswordCredential
  today: string
}

export function makeEnv(overrides: Partial<Env> = {}): Env {
  return { now: Date.now(), nonce: randomString(3), password: '', today: TODAY, ...overrides }
}

const CREDENTIAL_MISSING = 'Kata sandi tidak bisa dibuat. Coba lagi.'

function newId(prefix: string, env: Env): string {
  return `${prefix}${env.now}${env.nonce}`
}

export interface Out<R> {
  state: DomainState
  result: R
}

function done(state: DomainState): Out<void> {
  return { state, result: undefined }
}

function out<R>(state: DomainState, result: R): Out<R> {
  return { state, result }
}

function mapGroup(groups: CareGroup[], groupId: string, fn: (g: CareGroup) => CareGroup): CareGroup[] {
  return groups.map((g) => (g.id === groupId ? fn(g) : g))
}

function mapMeeting(group: CareGroup, meetingId: string, fn: (m: CareGroup['meetings'][number]) => CareGroup['meetings'][number]): CareGroup {
  return { ...group, meetings: group.meetings.map((m) => (m.id === meetingId ? fn(m) : m)) }
}

// ---------------------------------------------------------------------------
// Handlers
// ---------------------------------------------------------------------------

const NOT_FOUND_ACCOUNT = 'Akun tidak ditemukan.'

export interface RegisterInput { name: string; phone: string }
export interface CreateUserInput { name: string; phone: string; role?: Role; careGroupId?: string | null }
export interface CreateUserOk { password: string; userId: string }
export interface PromoteGrant { alreadyHadAccount: boolean; password: string | null }
export interface PromoteOk { newRole: MemberRole; grant: PromoteGrant | null }

export const handlers = {
  // Credentials are verified by platform/auth.ts (async hashing, throttling) BEFORE this runs; the
  // reducer only records who is signed in.
  signIn(s: DomainState, _env: Env, userId: string): Out<boolean> {
    if (!selectAllUsers(s).some((u) => u.id === userId)) return out(s, false)
    return out({ ...s, authUserId: userId }, true)
  },

  logout(s: DomainState): Out<void> {
    return done({ ...s, authUserId: null })
  },

  // Self-registration no longer creates an active account — it queues a pending request. A Super
  // Admin approves it (assigning a Care Group), which is when a password is generated.
  registerUser(s: DomainState, env: Env, { name, phone }: RegisterInput): Out<Result<{ pending: true }>> {
    const nameCheck = validateName(name)
    if (!nameCheck.ok) return out(s, nameCheck)
    const phoneCheck = validatePhone(phone)
    if (!phoneCheck.ok) return out(s, phoneCheck)
    const cleanPhone = phoneCheck.value
    if (selectAllUsers(s).some((u) => samePhone(u.phone, cleanPhone))) {
      return out(s, { ok: false, error: 'Nomor WA ini sudah terdaftar. Silakan masuk.' })
    }
    if (s.pendingRegistrations.some((p) => samePhone(p.phone, cleanPhone))) {
      return out(s, { ok: false, error: 'Nomor WA ini sudah mengajukan pendaftaran. Mohon tunggu persetujuan admin.' })
    }
    const entry = { id: newId('pend', env), name: nameCheck.value, phone: cleanPhone, date: env.today }
    return out({ ...s, pendingRegistrations: [...s.pendingRegistrations, entry] }, { ok: true, pending: true })
  },

  // Creates a fully active account with a generated password. Every jemaat account is placed into
  // a Care Group immediately — there is no "registered but unplaced" state.
  createUser(s: DomainState, env: Env, { name, phone, role = 'jemaat', careGroupId = null }: CreateUserInput): Out<Result<CreateUserOk>> {
    const nameCheck = validateName(name)
    if (!nameCheck.ok) return out(s, nameCheck)
    const phoneCheck = validatePhone(phone)
    if (!phoneCheck.ok) return out(s, phoneCheck)
    const cleanPhone = phoneCheck.value
    if (!env.credential || !env.password) return out(s, { ok: false, error: CREDENTIAL_MISSING })
    if (selectAllUsers(s).some((u) => samePhone(u.phone, cleanPhone))) {
      return out(s, { ok: false, error: 'Nomor WA ini sudah terdaftar.' })
    }
    if (role === 'jemaat' && !careGroupId) {
      return out(s, { ok: false, error: 'Anggota harus ditempatkan ke sebuah Care Group.' })
    }
    if (role === 'jemaat' && careGroupId && !s.careGroups.some((g) => g.id === careGroupId)) {
      return out(s, { ok: false, error: 'Care Group tidak ditemukan.' })
    }
    const password = env.password
    const userId = newId('u', env)
    const cleanName = nameCheck.value
    const initials = initialsOf(cleanName)
    let memberId: string | null = null
    let careGroups = s.careGroups

    if (role === 'jemaat' && careGroupId) {
      memberId = newId('m', env)
      const mid = memberId
      careGroups = mapGroup(careGroups, careGroupId, (g) => ({
        ...g,
        members: [...g.members, { id: mid, name: cleanName, initials, role: 'Anggota Baru', phone: cleanPhone }],
      }))
    }

    const newUser: StoredAccount = {
      id: userId,
      name: cleanName,
      initials,
      phone: cleanPhone,
      credential: env.credential,
      role,
      journeyStageId: role === 'jemaat' ? 'newcomer' : role === 'admin' ? 'leader' : 'coach',
      careGroupId: memberId ? careGroupId : null,
      memberId,
    }
    return out({ ...s, careGroups, registeredUsers: [...s.registeredUsers, newUser] }, { ok: true, password, userId })
  },

  approvePendingRegistration(s: DomainState, env: Env, pendingId: string, careGroupId: string | null): Out<Result<CreateUserOk>> {
    const pending = s.pendingRegistrations.find((p) => p.id === pendingId)
    if (!pending) return out(s, { ok: false, error: 'Pendaftaran tidak ditemukan.' })
    if (!careGroupId) return out(s, { ok: false, error: 'Pilih Care Group untuk menempatkan peserta ini.' })
    const created = handlers.createUser(s, env, { name: pending.name, phone: pending.phone, role: 'jemaat', careGroupId })
    if (!created.result.ok) return created
    return out(
      { ...created.state, pendingRegistrations: created.state.pendingRegistrations.filter((p) => p.id !== pendingId) },
      created.result,
    )
  },

  rejectPendingRegistration(s: DomainState, _env: Env, pendingId: string): Out<void> {
    return done({ ...s, pendingRegistrations: s.pendingRegistrations.filter((p) => p.id !== pendingId) })
  },

  checkInPelayanan(s: DomainState, env: Env, input: { roleName: string; note?: string; date?: string }): Out<void> {
    const user = selectUser(s)
    if (!user) return done(s)
    const group = selectMyCareGroup(s, user)
    const entry = {
      id: newId('pc', env),
      memberId: user.memberId ?? null,
      memberName: user.name,
      careGroupId: user.careGroupId,
      careGroupName: group?.name ?? '-',
      roleName: input.roleName,
      date: input.date || env.today,
      note: clampText(input.note, LIMITS.note),
    }
    return done({ ...s, pelayananCheckins: [entry, ...s.pelayananCheckins] })
  },

  markSaatTeduhDone(s: DomainState, env: Env): Out<void> {
    const user = selectUser(s)
    if (!user) return done(s)
    if (s.bibleReadingCheckins.some((c) => c.userId === user.id && c.date === env.today)) return done(s)
    return done({
      ...s,
      bibleReadingCheckins: [...s.bibleReadingCheckins, { id: newId('br', env), userId: user.id, date: env.today }],
    })
  },

  toggleRenunganLike(s: DomainState, _env: Env, renunganId: string): Out<void> {
    const user = selectUser(s)
    if (!user) return done(s)
    const likedHere = s.renunganLikedIds[user.id] ?? []
    const alreadyLiked = likedHere.includes(renunganId)
    return done({
      ...s,
      renunganList: s.renunganList.map((r) => (r.id === renunganId ? { ...r, likes: r.likes + (alreadyLiked ? -1 : 1) } : r)),
      renunganLikedIds: {
        ...s.renunganLikedIds,
        [user.id]: alreadyLiked ? likedHere.filter((id) => id !== renunganId) : [...likedHere, renunganId],
      },
    })
  },

  addRenunganComment(s: DomainState, env: Env, renunganId: string, text: string): Out<void> {
    const clean = clampText(text, LIMITS.comment, { multiline: true })
    const user = selectUser(s)
    if (!user || !clean) return done(s)
    const item = s.renunganList.find((r) => r.id === renunganId)
    if (item?.comments.some((c) => c.userId === user.id)) return done(s) // one comment per person
    const comment = { id: newId('c', env), userId: user.id, memberName: user.name, text: clean, date: env.today }
    return done({
      ...s,
      renunganList: s.renunganList.map((r) => (r.id === renunganId ? { ...r, comments: [...r.comments, comment] } : r)),
    })
  },

  setGrowthDate(s: DomainState, _env: Env, milestoneId: MilestoneId, date: string | null): Out<void> {
    const user = selectUser(s)
    if (!user) return done(s)
    return done({
      ...s,
      growthDates: { ...s.growthDates, [user.id]: { ...s.growthDates[user.id], [milestoneId]: date || null } },
    })
  },

  addOtherTraining(s: DomainState, env: Env, input: { name: string; date: string }): Out<void> {
    const user = selectUser(s)
    const name = clampText(input.name, LIMITS.title)
    if (!user || !name) return done(s)
    const entry = { id: newId('ot', env), name, date: input.date }
    return done({ ...s, otherTrainings: { ...s.otherTrainings, [user.id]: [...(s.otherTrainings[user.id] ?? []), entry] } })
  },

  removeOtherTraining(s: DomainState, _env: Env, id: string): Out<void> {
    const user = selectUser(s)
    if (!user) return done(s)
    return done({
      ...s,
      otherTrainings: { ...s.otherTrainings, [user.id]: (s.otherTrainings[user.id] ?? []).filter((t) => t.id !== id) },
    })
  },

  addInvitation(s: DomainState, env: Env, invitedName: string): Out<void> {
    const user = selectUser(s)
    const name = clampText(invitedName, LIMITS.name)
    if (!user?.memberId || !name) return done(s)
    const entry = {
      id: newId('inv', env),
      memberId: user.memberId,
      careGroupId: user.careGroupId,
      invitedName: name,
      date: env.today,
    }
    return done({ ...s, invitations: [entry, ...s.invitations] })
  },

  // Prayer dates use the app's fixed clock (TODAY) like every other date, not the device clock.
  // Anonymous by default: the author's name is then never stored on the entry.
  addPrayer(s: DomainState, env: Env, input: { name?: string; text: string; category: PrayerCategory; isAnonymous?: boolean }): Out<Result> {
    const text = validateText(input.text, 'Isi pokok doa', LIMITS.prayer, { multiline: true })
    if (!text.ok) return out(s, text)
    const user = selectUser(s)
    const isAnonymous = input.isAnonymous !== false
    const entry = {
      id: newId('p', env),
      name: isAnonymous ? 'Anonim' : clampText(input.name, LIMITS.name) || user?.name || 'Anonim',
      text: text.value,
      category: input.category,
      prayedCount: 0,
      date: env.today,
      careGroupId: user?.careGroupId ?? null,
      isAnonymous,
    }
    return out({ ...s, prayers: [entry, ...s.prayers] }, { ok: true })
  },

  prayFor(s: DomainState, _env: Env, id: string): Out<void> {
    if (s.prayedIds.includes(id)) return done(s)
    return done({
      ...s,
      prayers: s.prayers.map((p) => (p.id === id ? { ...p, prayedCount: p.prayedCount + 1 } : p)),
      prayedIds: [...s.prayedIds, id],
    })
  },

  submitServiceApplication(
    s: DomainState,
    env: Env,
    input: { roleId: SdaRoleId; roleName: string; reason: string; availability: string },
  ): Out<void> {
    const user = selectUser(s)
    const group = selectMyCareGroup(s, user)
    const entry = {
      id: newId('sa', env),
      memberId: user?.memberId ?? null,
      memberName: user?.name ?? '',
      careGroupId: user?.careGroupId ?? null,
      careGroupName: group?.name ?? '-',
      roleId: input.roleId,
      roleName: input.roleName,
      reason: clampText(input.reason, LIMITS.reason, { multiline: true }),
      availability: clampText(input.availability, LIMITS.shortText),
      date: env.today,
      reviewed: false,
    }
    return done({ ...s, serviceApplications: [entry, ...s.serviceApplications] })
  },

  toggleApplicationReviewed(s: DomainState, _env: Env, id: string): Out<void> {
    return done({ ...s, serviceApplications: s.serviceApplications.map((a) => (a.id === id ? { ...a, reviewed: !a.reviewed } : a)) })
  },

  // The 14-day edit lock is enforced in the UI (isAttendanceLocked), as in the web prototype.
  toggleAttendance(s: DomainState, _env: Env, groupId: string, meetingId: string, memberId: string): Out<void> {
    return done({
      ...s,
      careGroups: mapGroup(s.careGroups, groupId, (g) =>
        mapMeeting(g, meetingId, (m) => ({ ...m, attendance: { ...m.attendance, [memberId]: !m.attendance[memberId] } })),
      ),
    })
  },

  // Optional reason for a "Tidak hadir" mark (e.g. "Sakit", "Izin") — separate from the boolean.
  setAttendanceNote(s: DomainState, _env: Env, groupId: string, meetingId: string, memberId: string, note: string): Out<void> {
    return done({
      ...s,
      careGroups: mapGroup(s.careGroups, groupId, (g) =>
        mapMeeting(g, meetingId, (m) => ({ ...m, attendanceNotes: { ...m.attendanceNotes, [memberId]: clampText(note, LIMITS.note) } })),
      ),
    })
  },

  addMemberToGroup(
    s: DomainState,
    env: Env,
    groupId: string,
    input: { name: string; phone?: string; address?: string; university?: string; birthDate?: string | null },
  ): Out<Result> {
    const nameCheck = validateName(input.name)
    if (!nameCheck.ok) return out(s, nameCheck)
    let phone: string | undefined
    if (input.phone?.trim()) {
      const phoneCheck = validatePhone(input.phone)
      if (!phoneCheck.ok) return out(s, phoneCheck)
      phone = phoneCheck.value
    }
    const birth = validateBirthDate(input.birthDate)
    if (!birth.ok) return out(s, birth)
    if (!s.careGroups.some((g) => g.id === groupId)) return out(s, { ok: false, error: 'Care Group tidak ditemukan.' })
    const name = nameCheck.value
    const member = {
      id: newId('m', env),
      name,
      phone,
      address: clampText(input.address, LIMITS.address),
      university: clampText(input.university, LIMITS.university),
      birthDate: birth.value,
      initials: initialsOf(name),
      role: 'Anggota Baru' as const,
    }
    return out({ ...s, careGroups: mapGroup(s.careGroups, groupId, (g) => ({ ...g, members: [...g.members, member] })) }, { ok: true })
  },

  moveMember(s: DomainState, _env: Env, memberId: string, fromGroupId: string, toGroupId: string): Out<void> {
    if (fromGroupId === toGroupId) return done(s)
    const fromGroup = s.careGroups.find((g) => g.id === fromGroupId)
    const member = fromGroup?.members.find((m) => m.id === memberId)
    if (!member) return done(s)

    // Linked accounts follow the member to the new Care Group.
    const linked = selectAllUsers(s).filter((u) => u.memberId === memberId)
    let userOverrides = s.userOverrides
    if (linked.length) {
      userOverrides = { ...userOverrides }
      linked.forEach((u) => {
        userOverrides[u.id] = { ...userOverrides[u.id], careGroupId: toGroupId }
      })
    }

    const careGroups = s.careGroups.map((g) => {
      if (g.id === fromGroupId) {
        return {
          ...g,
          leaderId: g.leaderId === memberId ? null : g.leaderId,
          leaderName: g.leaderId === memberId ? 'Belum ditentukan' : g.leaderName,
          members: g.members.filter((m) => m.id !== memberId),
        }
      }
      if (g.id === toGroupId) return { ...g, members: [...g.members, { ...member, role: 'Anggota' as const }] }
      return g
    })
    return done({ ...s, careGroups, userOverrides })
  },

  addEvent(s: DomainState, env: Env, input: { date: string; time: string; title: string; category: EventCategory; location: string; note?: string }): Out<void> {
    const entry: Event = {
      id: newId('e', env),
      ...input,
      title: clampText(input.title, LIMITS.title),
      location: clampText(input.location, LIMITS.location),
      note: input.note === undefined ? undefined : clampText(input.note, LIMITS.shortText),
    }
    return done({
      ...s,
      events: [...s.events, entry].sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time)),
    })
  },

  addMeetingToGroup(s: DomainState, env: Env, groupId: string, input: { date: string; topic: string; description?: string }): Out<void> {
    const meeting = {
      id: newId('mt', env),
      date: input.date,
      topic: clampText(input.topic, LIMITS.topic),
      description: clampText(input.description, LIMITS.description, { multiline: true }),
      attendance: {},
      attendanceNotes: {},
    }
    const next: DomainState = { ...s, careGroups: mapGroup(s.careGroups, groupId, (g) => ({ ...g, meetings: [...g.meetings, meeting] })) }
    const group = s.careGroups.find((g) => g.id === groupId)
    if (!group) return done(next)
    // A CG meeting also shows up in the church-wide Jadwal.
    return handlers.addEvent(next, env, {
      date: input.date,
      time: group.meetingTime,
      title: `Pertemuan ${group.name}`,
      category: 'Care Group',
      location: group.meetingLocation,
    })
  },

  // Edits a meeting's own fields — gated in the UI to meetings that haven't happened yet; unrelated
  // to the 14-day lock, which is about editing *who attended*.
  updateMeeting(s: DomainState, _env: Env, groupId: string, meetingId: string, input: { date: string; topic: string; description?: string }): Out<void> {
    return done({
      ...s,
      careGroups: mapGroup(s.careGroups, groupId, (g) =>
        mapMeeting(g, meetingId, (m) => ({ ...m, date: input.date, topic: clampText(input.topic, LIMITS.topic), description: clampText(input.description, LIMITS.description, { multiline: true }) })),
      ),
    })
  },

  // One-step promotion (Anggota -> Pengurus CG -> Calon Leader -> Kandidat Leader), in that exact
  // order. Reaching "Kandidat Leader" grants real Ketua Komsel access to the same Care Group (a
  // co-leader): a login account is created (needs a phone on file) or an existing jemaat account is
  // upgraded to admin in place.
  promoteMember(s: DomainState, env: Env, groupId: string, memberId: string): Out<Result<PromoteOk>> {
    const group = s.careGroups.find((g) => g.id === groupId)
    const member = group?.members.find((m) => m.id === memberId)
    if (!member) return out(s, { ok: false, error: 'Anggota tidak ditemukan.' })

    const nextRole = nextPromotionRole(member.role)
    if (!nextRole) {
      return out(s, { ok: false, error: `${member.name} sudah berada di tahap tertinggi yang bisa dinaikkan lewat panel ini.` })
    }

    let registeredUsers = s.registeredUsers
    let grant: PromoteGrant | null = null
    if (nextRole === 'Kandidat Leader') {
      const all = selectAllUsers(s)
      const existing = all.find((u) => u.memberId === memberId)
      if (existing) {
        if (existing.role !== 'admin' && existing.role !== 'super_admin') {
          if (demoUsers.some((u) => u.id === existing.id)) {
            return out(s, { ok: false, error: 'Akun demo bawaan tidak bisa diubah otomatis lewat sini.' })
          }
          registeredUsers = registeredUsers.map((u) =>
            u.id === existing.id ? { ...u, role: 'admin', careGroupId: groupId, journeyStageId: 'leader' } : u,
          )
        }
        grant = { alreadyHadAccount: true, password: null }
      } else {
        if (!env.credential || !env.password) return out(s, { ok: false, error: CREDENTIAL_MISSING })
        if (!member.phone) {
          return out(s, {
            ok: false,
            error: 'Isi dulu Nomor HP anggota ini (di tab Peserta Komsel) sebelum menaikkan ke Kandidat Leader — dipakai untuk akun login barunya.',
          })
        }
        if (all.some((u) => samePhone(u.phone, member.phone))) {
          return out(s, { ok: false, error: 'Nomor HP anggota ini sudah dipakai akun lain. Perbarui datanya dulu.' })
        }
        const newUser: StoredAccount = {
          id: newId('u', env),
          name: member.name,
          initials: member.initials,
          phone: member.phone,
          credential: env.credential,
          role: 'admin',
          journeyStageId: 'leader',
          careGroupId: groupId,
          memberId: member.id,
        }
        registeredUsers = [...registeredUsers, newUser]
        grant = { alreadyHadAccount: false, password: env.password }
      }
    }

    const careGroups = mapGroup(s.careGroups, groupId, (g) => ({
      ...g,
      members: g.members.map((m) => (m.id === memberId ? { ...m, role: nextRole } : m)),
    }))
    return out({ ...s, careGroups, registeredUsers }, { ok: true, newRole: nextRole, grant })
  },

  // A single editable free-text bio on the CG's profile; overwrites the previous one.
  setCgDescription(s: DomainState, _env: Env, groupId: string, description: string): Out<void> {
    return done({ ...s, careGroups: mapGroup(s.careGroups, groupId, (g) => ({ ...g, description: clampText(description, LIMITS.description, { multiline: true }) })) })
  },

  addCareGroup(
    s: DomainState,
    env: Env,
    input: {
      name: string
      category: CareGroupCategory
      leaderName: string
      meetingDay: string
      meetingTime: string
      meetingLocation: string
      frequency: string
    },
  ): Out<void> {
    const leaderId = newId('m', env)
    const leaderName = clampText(input.leaderName, LIMITS.name)
    // Code "KKNN": category code + next sequence number within that category.
    const sequence = s.careGroups.filter((g) => g.category === input.category).length + 1
    const group: CareGroup = {
      id: newId('cg', env),
      code: `${careGroupCategoryCodes[input.category] ?? '04'}${String(sequence).padStart(2, '0')}`,
      name: clampText(input.name, LIMITS.name),
      quote: '',
      description: '',
      category: input.category,
      leaderId,
      leaderName,
      coachId: null,
      coachName: 'Belum ditentukan',
      meetingDay: input.meetingDay,
      meetingTime: input.meetingTime,
      meetingLocation: clampText(input.meetingLocation, LIMITS.location),
      frequency: clampText(input.frequency, LIMITS.shortText),
      members: [{ id: leaderId, name: leaderName, initials: initialsOf(leaderName), role: 'Leader' }],
      meetings: [],
      activityPhotos: [],
    }
    return done({ ...s, careGroups: [...s.careGroups, group] })
  },

  setCareGroupLeader(s: DomainState, _env: Env, groupId: string, memberId: string): Out<void> {
    return done({
      ...s,
      careGroups: s.careGroups.map((g) => {
        if (g.id !== groupId) return g
        const newLeader = g.members.find((m) => m.id === memberId)
        if (!newLeader) return g
        return {
          ...g,
          leaderId: newLeader.id,
          leaderName: newLeader.name,
          members: g.members.map((m) =>
            m.id === memberId ? { ...m, role: 'Leader' as const } : m.role === 'Leader' ? { ...m, role: 'Anggota' as const } : m,
          ),
        }
      }),
    })
  },

  // One Coach per CG. coachUserId is a login account id (role 'coach'), not a CG member.
  setCareGroupCoach(s: DomainState, _env: Env, groupId: string, coachUserId: string | null): Out<void> {
    const coach = selectAllUsers(s).find((u) => u.id === coachUserId)
    return done({
      ...s,
      careGroups: mapGroup(s.careGroups, groupId, (g) => ({
        ...g,
        coachId: coachUserId || null,
        coachName: coach ? coach.name : 'Belum ditentukan',
      })),
    })
  },

  // Own profile. The WA number is the login identity, so it isn't editable here (Leader -> Admin).
  updateProfile(
    s: DomainState,
    _env: Env,
    input: { name: string; address?: string; university?: string; birthDate?: string },
  ): Out<Result> {
    const user = selectUser(s)
    if (!user) return out(s, { ok: false, error: 'Belum masuk.' })
    const nameCheck = validateName(input.name)
    if (!nameCheck.ok) return out(s, nameCheck)
    const birth = validateBirthDate(input.birthDate)
    if (!birth.ok) return out(s, birth)
    const name = nameCheck.value
    const initials = initialsOf(name)
    const userOverrides = { ...s.userOverrides, [user.id]: { ...s.userOverrides[user.id], name, initials } }
    let careGroups = s.careGroups
    const memberId = user.memberId
    if (memberId && user.careGroupId) {
      careGroups = mapGroup(careGroups, user.careGroupId, (g) => ({
        ...g,
        leaderName: g.leaderId === memberId ? name : g.leaderName,
        members: g.members.map((m) =>
          m.id === memberId
            ? { ...m, name, initials, address: clampText(input.address, LIMITS.address), university: clampText(input.university, LIMITS.university), birthDate: birth.value }
            : m,
        ),
      }))
    }
    return out({ ...s, userOverrides, careGroups }, { ok: true })
  },

  // The current password is verified and the new one validated + hashed by the provider's async
  // `changePassword` (platform/credentials.ts); the reducer only swaps in the new hash.
  setCredential(s: DomainState, _env: Env, userId: string, credential: PasswordCredential): Out<Result> {
    if (!selectAllUsers(s).some((u) => u.id === userId)) return out(s, { ok: false, error: NOT_FOUND_ACCOUNT })
    return out({ ...s, userOverrides: { ...s.userOverrides, [userId]: { ...s.userOverrides[userId], credential } } }, { ok: true })
  },

  setFontScale(s: DomainState, _env: Env, value: number): Out<void> {
    return done({ ...s, fontScale: value })
  },

  // Leader forwards a member's wish to change CG to the Super Admin.
  requestMemberTransfer(s: DomainState, env: Env, input: { memberId: string; toGroupId: string; reason: string }): Out<Result> {
    const user = selectUser(s)
    const from = s.careGroups.find((g) => g.id === user?.careGroupId)
    const to = s.careGroups.find((g) => g.id === input.toGroupId)
    const member = from?.members.find((m) => m.id === input.memberId)
    if (!user || !from || !to || !member) return out(s, { ok: false, error: 'Pilih anggota dan Care Group tujuan.' })
    if (from.id === to.id) return out(s, { ok: false, error: 'Care Group tujuan harus berbeda.' })
    if (s.transferRequests.some((r) => r.memberId === input.memberId && r.status === 'menunggu')) {
      return out(s, { ok: false, error: `${member.name} sudah punya permintaan pindah yang menunggu Admin.` })
    }
    const entry = {
      id: newId('tr', env),
      memberId: input.memberId,
      memberName: member.name,
      fromGroupId: from.id,
      fromGroupName: from.name,
      toGroupId: to.id,
      toGroupName: to.name,
      reason: clampText(input.reason, LIMITS.reason, { multiline: true }),
      requestedBy: user.name,
      date: env.today,
      status: 'menunggu' as const,
    }
    return out({ ...s, transferRequests: [entry, ...s.transferRequests] }, { ok: true })
  },

  resolveTransferRequest(s: DomainState, env: Env, id: string, approve: boolean): Out<void> {
    const req = s.transferRequests.find((r) => r.id === id)
    if (!req || req.status !== 'menunggu') return done(s)
    const moved = approve ? handlers.moveMember(s, env, req.memberId, req.fromGroupId, req.toGroupId).state : s
    return done({
      ...moved,
      transferRequests: moved.transferRequests.map((r) => (r.id === id ? { ...r, status: approve ? 'dipindahkan' : 'ditolak' } : r)),
    })
  },

  // Jobdesk Pengurus CG, edited by the Leader — one item per line.
  setPengurusJobdesk(s: DomainState, _env: Env, groupId: string, text: string): Out<void> {
    const items = clampText(text, LIMITS.jobdesk, { multiline: true }).split('\n').map((l) => l.trim()).filter(Boolean)
    return done({ ...s, careGroups: mapGroup(s.careGroups, groupId, (g) => ({ ...g, pengurusJobdesk: items })) })
  },

  addMateri(s: DomainState, env: Env, input: { week: string; title: string; verse: string; summary: string; questions: string }): Out<void> {
    const entry = {
      id: newId('mat', env),
      week: input.week,
      title: clampText(input.title, LIMITS.title),
      verse: clampText(input.verse, LIMITS.shortText),
      summary: clampText(input.summary, LIMITS.description, { multiline: true }),
      questions: clampText(input.questions, LIMITS.jobdesk, { multiline: true }).split('\n').map((q) => q.trim()).filter(Boolean),
    }
    return done({ ...s, materi: [entry, ...s.materi] })
  },
}

export type HandlerName = keyof typeof handlers
type Handlers = typeof handlers
export type ArgsOf<K extends HandlerName> = Handlers[K] extends (s: DomainState, env: Env, ...a: infer A) => unknown ? A : never
export type ResultOf<K extends HandlerName> = ReturnType<Handlers[K]>['result']

/** Actions of the reducer: one per command, plus lifecycle actions. */
export type Action =
  | { [K in HandlerName]: { type: K; args: ArgsOf<K>; env: Env } }[HandlerName]
  | { type: '@hydrate'; state: DomainState }
  | { type: '@reset' }

type AnyHandler = (s: DomainState, env: Env, ...args: unknown[]) => Out<unknown>

/** Runs an action, returning the next state and the command's result (if any). */
export function execute(state: DomainState, action: Action): Out<unknown> {
  if (action.type === '@hydrate') return out(action.state, undefined)
  if (action.type === '@reset') return out(resetState(state), undefined)
  const handler = handlers[action.type] as unknown as AnyHandler
  return handler(state, action.env, ...(action.args as unknown[]))
}

export function reduce(state: DomainState, action: Action): DomainState {
  return execute(state, action).state
}

/**
 * Wipes all data back to the seed. Keeps the font-scale preference and keeps the user signed in only
 * if their account still exists afterwards (bundled demo accounts do; in-app-created ones don't).
 */
export function resetState(current: DomainState): DomainState {
  const fresh = { ...createInitialState(), fontScale: current.fontScale }
  const keep = current.authUserId !== null && demoUsers.some((u) => u.id === current.authUserId)
  return { ...fresh, authUserId: keep ? current.authUserId : null }
}
