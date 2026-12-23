// Domain types for Shema (Care Group app, GKI Gejayan). Pure TypeScript — no React / RN imports.

/** Calendar date as 'YYYY-MM-DD'. The app never uses time zones: dates are plain calendar days. */
export type DateString = string
/** Year-agnostic birthday as 'MM-DD'. */
export type MonthDay = string

// ---------------------------------------------------------------------------
// Accounts & roles
// ---------------------------------------------------------------------------

export type Role = 'jemaat' | 'admin' | 'coach' | 'super_admin'

export type JourneyStageId = 'newcomer' | 'first' | 'second' | 'active' | 'leader' | 'coach'

export interface JourneyStage {
  id: JourneyStageId
  label: string
}

/**
 * Salted, iterated password hash (never the password). See platform/credentials.ts. A stand-in
 * for server-side authentication.
 */
export interface PasswordCredential {
  /** Hash scheme version (pepper + algorithm). */
  v: number
  salt: string
  hash: string
  iterations: number
}

/** A login account as screens see it: no credential. */
export interface Account {
  id: string
  /** Only the bundled demo accounts have a username. */
  username?: string
  role: Role
  name: string
  initials: string
  phone: string
  journeyStageId: JourneyStageId
  careGroupId: string | null
  /** CG member row this account is linked to (jemaat / promoted leaders). Absent for super admin & coach. */
  memberId?: string | null
}

/** An account as stored in state: the public account plus its password hash. Never given to screens. */
export interface StoredAccount extends Account {
  credential: PasswordCredential
}

/** The signed-in user as exposed to screens: an Account without credentials. */
export type User = Pick<
  Account,
  'id' | 'name' | 'initials' | 'phone' | 'role' | 'journeyStageId' | 'careGroupId' | 'memberId'
>

/** Changes made in-app on top of a bundled/registered account (name, password hash, Care Group). */
export type UserOverride = Partial<Pick<StoredAccount, 'name' | 'initials' | 'credential' | 'careGroupId'>>
export type UserOverrides = Record<string, UserOverride>

/** Self-registration awaiting Super Admin approval; no account exists until approved. */
export interface PendingRegistration {
  id: string
  name: string
  phone: string
  date: DateString
}

// ---------------------------------------------------------------------------
// Care Groups
// ---------------------------------------------------------------------------

export type CareGroupCategory =
  | 'Komunitas Persekutuan'
  | 'Komunitas Kegiatan'
  | 'Komunitas Badan Pelayanan'
  | 'Komunitas Lainnya'

export type MemberRole =
  | 'Anggota Baru'
  | 'Anggota'
  | 'Pengurus CG'
  | 'Calon Leader'
  | 'Kandidat Leader'
  | 'Leader'

export interface Member {
  id: string
  name: string
  initials: string
  role: MemberRole
  phone?: string
  address?: string
  university?: string
  birthDate?: MonthDay | null
}

export interface Meeting {
  id: string
  date: DateString
  topic: string
  description?: string
  /** memberId -> present. A missing key means "not filled in yet". */
  attendance: Record<string, boolean>
  /** memberId -> optional reason for absence (e.g. "Sakit"). Kept apart so toggling never wipes it. */
  attendanceNotes: Record<string, string>
}

export interface ActivityPhoto {
  id: string
  caption: string
  date: DateString
}

export interface CareGroup {
  id: string
  /** "KKNN": 2-digit category code + 2-digit sequence number in that category. */
  code: string
  name: string
  quote: string
  description: string
  category: CareGroupCategory
  leaderId: string | null
  leaderName: string
  /** Account id of the overseeing Coach (role 'coach'); not a CG member. */
  coachId: string | null
  coachName: string
  meetingDay: string
  meetingTime: string
  meetingLocation: string
  frequency: string
  members: Member[]
  meetings: Meeting[]
  activityPhotos: ActivityPhoto[]
  /** Leader-edited job description for Pengurus CG; falls back to defaultPengurusJobdesk. */
  pengurusJobdesk?: string[]
}

export type TransferStatus = 'menunggu' | 'dipindahkan' | 'ditolak'

/** Leader forwards a member's wish to change CG to the Super Admin. */
export interface TransferRequest {
  id: string
  memberId: string
  memberName: string
  fromGroupId: string
  fromGroupName: string
  toGroupId: string
  toGroupName: string
  reason: string
  requestedBy: string
  date: DateString
  status: TransferStatus
}

export type CapacityColor = 'coklat' | 'merah' | 'good'
export interface CapacityStatus {
  color: CapacityColor
  label: string
}

// ---------------------------------------------------------------------------
// Journey, tiers, growth
// ---------------------------------------------------------------------------

export type TierColor = 'hijau' | 'kuning' | 'merah' | 'coklat'
export type BadgeColor = 'good' | 'warn' | 'merah' | 'coklat'

/** Rolling-window achievement: `threshold` counted events within the last `windowDays` days. */
export interface Tier {
  id: string
  label: string
  color: TierColor
  windowDays: number
  threshold: number
}

export interface TierStats {
  totalAllTime: number
  currentTier: Tier | null
  nextTier: Tier | null
  nextTierCount: number
}

export interface ReadingStats extends TierStats {
  readToday: boolean
}

export interface AttendanceStats {
  streak: number
  totalHadir: number
  totalPertemuan: number
}

export type RoleStageId = 'member' | 'aktif' | 'melayani' | 'calon' | 'kandidat' | 'leader'
export interface RoleStage {
  id: RoleStageId
  label: string
}

export type MilestoneId = 'first' | 'second' | 'third' | 'cgLeader' | 'cgCoach'
export interface GrowthMilestone {
  id: MilestoneId
  label: string
}
/** Self-reported completion dates per milestone. */
export type GrowthDates = Partial<Record<MilestoneId, DateString | null>>

export interface OtherTraining {
  id: string
  name: string
  date: DateString | null
}

export type FaithfulJourneyId = 'rooted' | 'branching' | 'growing' | 'fruitful'
export interface FaithfulJourney {
  id: FaithfulJourneyId
  emoji: string
  name: string
  en: string
  kesan: string
  source: string
}

/** Progress of one tier-based journey, ready to render. */
export interface TierJourneyProgress {
  stats: TierStats
  /** 0..100 progress toward the next tier (100 when at the top). */
  pct: number
  /** e.g. "Mulai Berakar · 26/75 hari" or "Berakar Kokoh ✓". */
  meta: string
  total: number
}

export interface FruitfulJourneyProgress {
  stageIndex: number
  pct: number
  meta: string
}

export interface JourneyProgress {
  rooted: TierJourneyProgress
  branching: TierJourneyProgress
  growing: TierJourneyProgress
  fruitful: FruitfulJourneyProgress
}

export interface TierCoverage {
  /** Members with a data source (denominator). */
  eligible: number
  /** Members holding at least the lowest tier. */
  atLeastOne: number
  /** tierId -> members whose current tier is that tier. */
  counts: Record<string, number>
}

export interface StatistikSummary {
  totalMembers: number
  avgAttendancePct: number | null
  perGroupAttendance: { id: string; name: string; pct: number | null }[]
  bertumbuh: TierCoverage
  beranting: TierCoverage
  berakar: TierCoverage
  membersWithAccount: number
}

// ---------------------------------------------------------------------------
// Activities
// ---------------------------------------------------------------------------

export type EventCategory = 'Ibadah' | 'Care Group' | 'Coaching' | 'Training' | 'Acara Khusus'

export interface Event {
  id: string
  date: DateString
  time: string
  title: string
  category: EventCategory
  location: string
  note?: string
  milestoneId?: MilestoneId
}

export interface Materi {
  id: string
  week: string
  title: string
  verse: string
  summary: string
  questions: string[]
}

export interface Announcement {
  id: string
  date: DateString
  title: string
  body: string
  images: { id: string; caption: string; url?: string }[]
}

export type PrayerCategory = 'Kesehatan' | 'Keluarga' | 'Pekerjaan' | 'Syukur' | 'Lainnya'

export interface Prayer {
  id: string
  name: string
  text: string
  category: PrayerCategory
  prayedCount: number
  date: DateString
  /** Care Group of the person who posted it (absent on prayers saved before schema v3). */
  careGroupId?: string | null
  /** True when the author asked not to be named; `name` is then always 'Anonim'. Absent = legacy entry (see migration). */
  isAnonymous?: boolean
  /** Server-derived per-account state (present on API responses). */
  prayedByMe?: boolean
}

export interface Invitation {
  id: string
  memberId: string
  careGroupId: string | null
  invitedName: string
  date: DateString
}

export interface ContactInfo {
  name: string
  role: string
  phone: string
}

// ---------------------------------------------------------------------------
// Pelayanan (service)
// ---------------------------------------------------------------------------

export type SdaRoleId = 'greeter' | 'catcher' | 'caregroup' | 'leader' | 'pengurus' | 'coach' | 'shepherd'
export type SdaRoleColor = 'brand' | 'good' | 'ink' | 'warn'

export interface SdaRole {
  id: SdaRoleId
  name: string
  color: SdaRoleColor
  desc: string
}

export interface PresensiPelayananGroup {
  group: string
  items: string[]
}

export interface ServiceApplication {
  id: string
  memberId?: string | null
  memberName: string
  careGroupId: string | null
  careGroupName: string
  roleId: SdaRoleId
  roleName: string
  reason: string
  availability: string
  date: DateString
  reviewed: boolean
}

/** A member's self check-in for actually serving in a bidang. */
export interface PelayananCheckin {
  id: string
  memberId: string | null
  memberName: string
  careGroupId: string | null
  careGroupName: string
  roleName: string
  date: DateString
  note?: string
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
  /** Distinct people, not number of check-ins. */
  memberCount: number
  totalCheckins: number
  members: ServiceRecapMember[]
}

// ---------------------------------------------------------------------------
// Daily Bible reading (Temu Firman / Daily Shema)
// ---------------------------------------------------------------------------

export interface Comment {
  id: string
  userId: string | null
  memberName: string
  text: string
  date: DateString
}

export interface Renungan {
  id: string
  date: DateString
  title: string
  verse: string
  verseText: string
  image: { caption: string; url?: string | null }
  text: string[]
  audioLabel: string
  prayerGuide: string
  likes: number
  comments: Comment[]
  /** Server-derived per-user state (present on API responses). */
  likedByMe?: boolean
  read?: boolean
}

/** One day of Bible reading by one account (keyed by account id, not member id). */
export interface BibleReadingCheckin {
  id: string
  userId: string
  date: DateString
}

// ---------------------------------------------------------------------------
// Notifications
// ---------------------------------------------------------------------------

/** Every route path the app navigates to (src/app). `/admin` may carry a `?tab=` deep link. */
export type AppPath =
  | '/' | '/komsel' | '/temu-firman' | '/presensi' | '/admin' | '/profil'
  | '/pengaturan' | '/tentang' | '/jadwal' | '/doa' | '/presensi-pelayanan'
export type AppHref = AppPath | `/admin?tab=${string}`

export interface NotificationItem {
  id: string
  title: string
  sub: string
  /** Where tapping the notification goes, e.g. '/temu-firman', '/admin?tab=kehadiran'. */
  href?: AppHref
}

// ---------------------------------------------------------------------------
// Persisted app data
// ---------------------------------------------------------------------------

/** Everything that is persisted. Derived values (user, myCareGroup, ...) are computed from this. */
export interface DomainState {
  /** Signed-in account id. In memory only: the persisted session lives in SecureStore, not in the SQLite blob. */
  authUserId: string | null
  /** Accounts created in-app, on top of the bundled demo accounts. */
  registeredUsers: StoredAccount[]
  userOverrides: UserOverrides
  pendingRegistrations: PendingRegistration[]
  careGroups: CareGroup[]
  transferRequests: TransferRequest[]
  materi: Materi[]
  events: Event[]
  prayers: Prayer[]
  /** Prayer ids already prayed for on this device. */
  prayedIds: string[]
  serviceApplications: ServiceApplication[]
  pelayananCheckins: PelayananCheckin[]
  renunganList: Renungan[]
  /** userId -> renungan ids liked. */
  renunganLikedIds: Record<string, string[]>
  bibleReadingCheckins: BibleReadingCheckin[]
  /** userId -> milestone completion dates. */
  growthDates: Record<string, GrowthDates>
  /** userId -> other trainings attended. */
  otherTrainings: Record<string, OtherTraining[]>
  invitations: Invitation[]
  /** Text scale multiplier (1 = default). */
  fontScale: number
}

export type Ok<T = object> = { ok: true } & T
export type Fail = { ok: false; error: string }
export type Result<T = object> = Ok<T> | Fail
