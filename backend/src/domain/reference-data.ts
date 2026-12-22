// Static reference catalogs (journey stages, tier ladders, ministry fields, roles, ...).
// These are exposed through GET /api/v1/meta and also used by services for validation/labels.

export const ROLE_LABELS = {
  jemaat: 'Anggota',
  admin: 'Ketua Komsel',
  coach: 'Coach',
  super_admin: 'Super Admin',
} as const

export const JOURNEY_STAGES = [
  { id: 'newcomer', label: 'New Comer' },
  { id: 'first', label: 'First Coaching' },
  { id: 'second', label: 'Second Coaching' },
  { id: 'active', label: 'Member Care Group' },
  { id: 'leader', label: 'Training Leader' },
  { id: 'coach', label: 'Training Coach' },
] as const

export const JOURNEY_STAGE_IDS = JOURNEY_STAGES.map((s) => s.id) as [
  'newcomer',
  'first',
  'second',
  'active',
  'leader',
  'coach',
]

/** Minimum past attendances needed to graduate from "mengikuti" to formal "Member Care Group". */
export const MEMBERSHIP_ATTENDANCE_THRESHOLD = 4

export const GROWTH_MILESTONES = [
  { id: 'first', label: 'First Coaching' },
  { id: 'second', label: 'Second Coaching' },
  { id: 'third', label: 'Third Coaching' },
  { id: 'cgLeader', label: 'CG Leader Training' },
  { id: 'cgCoach', label: 'CG Coach Training' },
] as const

export const GROWTH_MILESTONE_IDS = GROWTH_MILESTONES.map((m) => m.id) as [
  'first',
  'second',
  'third',
  'cgLeader',
  'cgCoach',
]

export const CARE_GROUP_CATEGORIES = [
  'Komunitas Persekutuan',
  'Komunitas Kegiatan',
  'Komunitas Badan Pelayanan',
  'Komunitas Lainnya',
] as const

export const CARE_GROUP_CATEGORY_CODES: Record<string, string> = {
  'Komunitas Persekutuan': '01',
  'Komunitas Kegiatan': '02',
  'Komunitas Badan Pelayanan': '03',
  'Komunitas Lainnya': '04',
}

export const CG_MIN_MEMBERS = 4
export const CG_MAX_MEMBERS = 15

export const CG_GENERAL_INFO = {
  definition:
    'Care Group (CG) adalah komunitas hidup yang bersekutu, melayani, dan berjalan bersama dalam kehidupan sehari-hari. Setiap orang diharapkan masuk dalam salah satu Care Group.',
  capacityRule: `Satu Care Group beranggotakan minimal ${CG_MIN_MEMBERS} dan maksimal ${CG_MAX_MEMBERS} orang. Setelah mencapai batas maksimal, CG diharapkan membelah menjadi dua CG baru agar tetap bertumbuh secara sehat.`,
  namingRule:
    'Penamaan CG bebas dan disetujui admin. Setiap CG mendapat kode "KKNN" — 2 digit pertama adalah kode kategori/badan pelayanan, 2 digit berikutnya adalah nomor urut terbentuknya CG dalam kategori tersebut.',
  registrationSteps: [
    'Hubungi admin utama atau Ketua Komsel untuk menyatakan minat bergabung.',
    'Pilih atau ditempatkan pada salah satu Care Group yang masih memiliki kuota.',
    'Ikuti pertemuan CG beberapa kali sebagai peserta sebelum menjadi member resmi.',
  ],
  trainingScheduleNote:
    'First Coaching dan Second Coaching diadakan tiap minggu. Training gerejawi lainnya diadakan paling lambat 3 bulan sekali.',
} as const

export const CG_ROLE_JOBDESK = [
  { role: 'Anggota', desc: 'Mengikuti pertemuan rutin CG dan bertumbuh bersama anggota lain.' },
  { role: 'Calon Leader', desc: 'Anggota yang mulai dipersiapkan dan dibina untuk memimpin CG.' },
  { role: 'Kandidat Leader', desc: 'Calon leader yang sudah mengikuti training kepemimpinan dan siap ditempatkan.' },
  { role: 'Leader', desc: 'Memimpin satu CG — memelihara spiritualitas anggota dan menggerakkan pelayanan.' },
] as const

export const DEFAULT_PENGURUS_JOBDESK = [
  'Membantu Leader menghidupkan Care Group dengan berbagai kegiatannya.',
  'Menyiapkan tempat dan konsumsi pertemuan.',
  'Mengingatkan jadwal dan menyambut anggota baru.',
] as const

export const MEMBER_ROLES = [
  'Anggota Baru',
  'Anggota',
  'Pengurus CG',
  'Calon Leader',
  'Kandidat Leader',
  'Leader',
] as const

export interface Tier {
  id: string
  label: string
  color: 'hijau' | 'kuning' | 'merah' | 'coklat'
  windowDays: number
  threshold: number
}

/** Individual attendance growth ladder ("Status Pertumbuhan"). Strongest tier first. */
export const CG_GROWTH_TIERS: readonly Tier[] = [
  { id: 'kokoh', label: 'Bertumbuh Kokoh', color: 'hijau', windowDays: 1095, threshold: 73 },
  { id: 'sehat-merah', label: 'Bertumbuh Sehat', color: 'merah', windowDays: 1095, threshold: 72 },
  { id: 'sehat-kuning', label: 'Bertumbuh Sehat', color: 'kuning', windowDays: 1095, threshold: 60 },
  { id: 'kuat-merah', label: 'Bertumbuh Kuat', color: 'merah', windowDays: 365, threshold: 24 },
  { id: 'kuat-kuning', label: 'Bertumbuh Kuat', color: 'kuning', windowDays: 365, threshold: 20 },
  { id: 'merah', label: 'Bertumbuh', color: 'merah', windowDays: 180, threshold: 12 },
  { id: 'kuning', label: 'Bertumbuh', color: 'kuning', windowDays: 180, threshold: 10 },
  { id: 'mulai', label: 'Mulai Bertumbuh', color: 'coklat', windowDays: 90, threshold: 4 },
]

/** Invitation / multiplication ladder ("Beranting"). */
export const INVITATION_TIERS: readonly Tier[] = [
  { id: 'sehat', label: 'Beranting Sehat', color: 'hijau', windowDays: 1095, threshold: 9 },
  { id: 'lebat', label: 'Beranting Lebat', color: 'merah', windowDays: 365, threshold: 8 },
  { id: 'beranting', label: 'Beranting', color: 'kuning', windowDays: 180, threshold: 4 },
  { id: 'mulai', label: 'Mulai Beranting', color: 'coklat', windowDays: 90, threshold: 2 },
]

/** Daily Bible reading ladder ("Berakar"). */
export const READING_TIERS: readonly Tier[] = [
  { id: 'kokoh', label: 'Berakar Kokoh', color: 'hijau', windowDays: 1095, threshold: 1090 },
  { id: 'kuat-merah', label: 'Berakar Kuat', color: 'merah', windowDays: 1095, threshold: 1080 },
  { id: 'kuat-kuning', label: 'Berakar Kuat', color: 'kuning', windowDays: 1095, threshold: 900 },
  { id: 'dalam-merah', label: 'Berakar Dalam', color: 'merah', windowDays: 365, threshold: 360 },
  { id: 'dalam-kuning', label: 'Berakar Dalam', color: 'kuning', windowDays: 365, threshold: 300 },
  { id: 'merah', label: 'Berakar', color: 'merah', windowDays: 90, threshold: 90 },
  { id: 'kuning', label: 'Berakar', color: 'kuning', windowDays: 90, threshold: 75 },
  { id: 'coklat', label: 'Mulai Berakar', color: 'coklat', windowDays: 30, threshold: 25 },
]

export const ROLE_PROGRESSION_STAGES = [
  { id: 'member', label: 'Member' },
  { id: 'aktif', label: 'Member Aktif' },
  { id: 'melayani', label: 'Melayani CG / Pengurus CG' },
  { id: 'calon', label: 'Calon Leader' },
  { id: 'kandidat', label: 'Kandidat Leader' },
  { id: 'leader', label: 'Leader' },
] as const

export const CG_ROLE_TO_STAGE_ID: Record<string, string> = {
  'Anggota Baru': 'member',
  Anggota: 'aktif',
  'Pengurus CG': 'melayani',
  'Calon Leader': 'calon',
  'Kandidat Leader': 'kandidat',
  Leader: 'leader',
}

export const FAITHFUL_JOURNEYS = [
  {
    id: 'rooted',
    emoji: '🌱',
    name: 'Perjalanan Berakar',
    en: 'Rooted Journey',
    kesan: 'kuat, kokoh, berakar dalam Kristus',
    source: 'Dihitung dari Temu Firman (baca Alkitab) setiap hari.',
  },
  {
    id: 'branching',
    emoji: '🌿',
    name: 'Perjalanan Beranting',
    en: 'Branching Journey',
    kesan: 'berkembang dan membawa orang lain',
    source: 'Dihitung dari orang yang kamu ajak bergabung ke Care Group.',
  },
  {
    id: 'growing',
    emoji: '🌳',
    name: 'Perjalanan Bertumbuh',
    en: 'Growing Journey',
    kesan: 'proses pertumbuhan pribadi',
    source: 'Dihitung dari kehadiran Care Group (dan Temu Firman).',
  },
  {
    id: 'fruitful',
    emoji: '🍎',
    name: 'Perjalanan Berbuah',
    en: 'Fruitful Journey',
    kesan: 'menghasilkan buah nyata',
    source: 'Terjadi saat kamu bertumbuh menjadi Leader.',
  },
] as const

export const SDA_ROLES = [
  {
    id: 'greeter',
    name: 'Greeter',
    color: 'brand',
    desc: 'Aktifis yang bertugas menyambut/greeting, mendoakan, dan mengarahkan potensi jemaat. Disebut juga seorang Catcher.',
  },
  {
    id: 'catcher',
    name: 'Catcher',
    color: 'good',
    desc: 'Aktifis yang bertugas "menangkap" potensi aktifis baru — bisa jemaat lama atau baru yang belum melayani.',
  },
  {
    id: 'caregroup',
    name: 'Care Group (CG)',
    color: 'ink',
    desc: 'Komunitas hidup yang bersekutu, melayani, dan berjalan bersama dalam kehidupan sehari-hari. Setiap orang diharapkan masuk dalam salah satu Care Group.',
  },
  {
    id: 'leader',
    name: 'Leader',
    color: 'warn',
    desc: 'Pemimpin dari satu Care Group. Bertugas memelihara spiritualitas anggota, bersekutu, saling perhatian, saling berkunjung, dan menggerakkan untuk melayani & tumbuh bersama.',
  },
  {
    id: 'pengurus',
    name: 'Pengurus Care Group',
    color: 'good',
    desc: 'Aktifis yang membantu Leader menghidupkan Care Group dengan berbagai kegiatan CG-nya.',
  },
  {
    id: 'coach',
    name: 'Coach',
    color: 'brand',
    desc: 'Pemimpin dari berbagai pembinaan seperti First Coaching dan Second Coaching. Bisa juga menjadi pembimbing dari beberapa Leader.',
  },
  {
    id: 'shepherd',
    name: 'Shepherd',
    color: 'ink',
    desc: 'Pembimbing/pendamping dari beberapa Coach.',
  },
] as const

export const PELAYANAN_ROLES = SDA_ROLES.filter((role) => role.id !== 'caregroup')
export const SERVICE_ROLE_IDS = PELAYANAN_ROLES.map((role) => role.id)

export const PRESENSI_PELAYANAN_GROUPS = [
  { group: 'Ibadah', items: ['Ibadah KBU', 'Ibadah Ekspresif', 'Ibadah Inovatif', 'Ibadah Impresif', 'Ibadah Imersif'] },
  { group: 'Tim Pelayanan', items: ['Leksionari', 'Usher', 'Tim Doa', 'Tim Bunga', 'Multimedia', 'E-ministry'] },
  { group: 'Komisi', items: ['Komisi Anak', 'Komisi Remaja', 'Komisi Pemuda', 'Komisi Dewasa Muda', 'Komisi Dewasa'] },
] as const

export const PRESENSI_PELAYANAN_LIST: readonly string[] = PRESENSI_PELAYANAN_GROUPS.flatMap((g) => [...g.items])

export const EVENT_CATEGORIES = ['Ibadah', 'Care Group', 'Coaching', 'Training', 'Acara Khusus'] as const

export const PRAYER_CATEGORIES = ['Kesehatan', 'Keluarga', 'Pekerjaan', 'Syukur', 'Lainnya'] as const

export const CHURCH_CONTACTS = [
  { name: 'Sekretariat GKI Gejayan', role: 'Kantor Gereja', phone: '0274-512345' },
  { name: 'Admin Tim SDA', role: 'Pertanyaan seputar Care Group & pelayanan', phone: '0274-512346' },
] as const
