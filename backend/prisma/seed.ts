import 'dotenv/config'
import { PrismaClient } from '@prisma/client'
import { hashPassword } from '../src/lib/password.js'
import { parseDateOnly, shiftDate } from '../src/domain/date.js'
import { PRESENSI_PELAYANAN_LIST } from '../src/domain/reference-data.js'
import { normalizePhone } from '../src/domain/validation.js'

const canonicalPhone = (phone: string): string => normalizePhone(phone) ?? phone

const prisma = new PrismaClient()

const TODAY = '2026-08-13'
const d = (date: string) => parseDateOnly(date)

const DEMO_PASSWORD = 'demo123'

function initialsOf(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0] ?? '')
    .join('')
    .toUpperCase()
}

const careGroupsSeed = [
  {
    id: 'cg1',
    code: '0101',
    name: 'Care Group "Kasih Setia"',
    quote: 'Bersekutu, melayani, bertumbuh — bersama selalu lebih baik.',
    category: 'Komunitas Persekutuan',
    leaderId: 'm1',
    coachId: 'u_coach',
    meetingDay: 'Rabu',
    meetingTime: '19:00',
    meetingLocation: 'Rumah Kel. Santoso, Jl. Gejayan No. 12',
    frequency: '2x per bulan',
    members: [
      { id: 'm1', name: 'Andra Wijaya', role: 'Leader', phone: '0812-3456-7890', address: 'Jl. Gejayan No. 12, Depok, Sleman', university: '-', birthDate: '08-20' },
      { id: 'm2', name: 'Bunga Lestari', role: 'Pengurus CG', phone: '0813-2222-1111', address: 'Jl. Affandi No. 5, Sleman', university: 'UGM', birthDate: '03-15' },
      { id: 'm3', name: 'Calvin Tanto', role: 'Anggota', phone: '0812-1111-2222', address: 'Jl. Kaliurang Km 6, Sleman', university: 'UAJY', birthDate: '08-25' },
      { id: 'm4', name: 'Dinda Ayu', role: 'Anggota', phone: '0812-4444-5555', address: 'Jl. Colombo No. 8, Sleman', university: 'UNY', birthDate: '11-02' },
      { id: 'm5', name: 'Erik Susanto', role: 'Anggota', phone: '0813-5555-6666', address: 'Jl. Gejayan Gg. 3, Sleman', university: '-', birthDate: '01-10' },
      { id: 'm6', name: 'Felicia Halim', role: 'Anggota', phone: '0812-7777-8888', address: 'Jl. Nologaten No. 2, Sleman', university: 'UII', birthDate: '08-14' },
      { id: 'm7', name: 'Gilbert Prakoso', role: 'Anggota Baru', phone: '0812-6666-7777', address: 'Jl. Seturan No. 9, Sleman', university: 'UPN Veteran', birthDate: '05-30' },
    ],
    meetings: [
      { id: 'mt1', date: '2026-07-16', topic: 'Bersekutu dalam Kasih', attendance: { m1: true, m2: true, m3: true, m4: true, m5: true, m6: true, m7: false }, attendanceNotes: {} },
      { id: 'mt2', date: '2026-07-30', topic: 'Melayani Bersama', attendance: { m1: true, m2: true, m3: false, m4: true, m5: true, m6: false, m7: true }, attendanceNotes: { m3: 'Sakit' } },
      { id: 'mt5', date: '2026-08-09', topic: 'Doa & Sharing Singkat', attendance: { m1: true, m2: true, m3: true, m4: true, m5: true, m6: false, m7: true }, attendanceNotes: { m6: 'Izin, ada acara keluarga' } },
      { id: 'mt3', date: '2026-08-13', topic: 'Bertumbuh dalam Firman', attendance: {}, attendanceNotes: {} },
    ],
    activityPhotos: [
      { id: 'ap1', caption: 'Doa & sharing singkat di rumah Kel. Santoso', date: '2026-08-09' },
      { id: 'ap2', caption: 'Merayakan ulang tahun Felicia bersama-sama', date: '2026-07-30' },
      { id: 'ap3', caption: 'Bersekutu sambil makan malam bersama', date: '2026-07-16' },
    ],
  },
  {
    id: 'cg2',
    code: '0201',
    name: 'Care Group "Sukacita"',
    quote: 'Sukacita adalah kekuatan kita.',
    category: 'Komunitas Kegiatan',
    leaderId: 'm8',
    coachId: 'u_coach',
    meetingDay: 'Jumat',
    meetingTime: '19:30',
    meetingLocation: 'GKI Gejayan, Ruang 4',
    frequency: '2x per bulan',
    members: [
      { id: 'm8', name: 'Hana Puspita', role: 'Leader', phone: '0813-1111-0000', address: 'Jl. Sagan No. 1, Sleman', university: '-', birthDate: '09-01' },
      { id: 'm9', name: 'Indra Kusuma', role: 'Anggota', phone: '0813-2222-0000', address: 'Jl. Kledokan No. 4, Sleman', university: 'UGM', birthDate: '08-18' },
      { id: 'm10', name: 'Joyce Aritonang', role: 'Anggota', phone: '0813-3333-0000', address: 'Jl. Babarsari No. 6, Sleman', university: 'UPN Veteran', birthDate: '12-25' },
    ],
    meetings: [{ id: 'mt4', date: '2026-08-14', topic: 'Melayani dengan Sukacita', attendance: {}, attendanceNotes: {} }],
    activityPhotos: [{ id: 'ap4', caption: 'Latihan pujian sebelum ibadah multikultural', date: '2026-07-25' }],
  },
  {
    id: 'cg3',
    code: '0301',
    name: 'Care Group "Damai Sejahtera"',
    quote: 'Damai sejahtera Kristus memerintah dalam hati kita.',
    category: 'Komunitas Badan Pelayanan',
    leaderId: 'm11',
    coachId: null,
    meetingDay: 'Sabtu',
    meetingTime: '16:00',
    meetingLocation: 'Rumah Kel. Halim',
    frequency: '1x per bulan',
    members: [
      { id: 'm11', name: 'Kevin Halim', role: 'Leader', phone: '0813-4444-0000', address: 'Jl. Nologaten No. 10, Sleman', university: '-', birthDate: '02-14' },
      { id: 'm12', name: 'Lidya Wijaya', role: 'Anggota', phone: '0813-5555-0000', address: 'Jl. Seturan No. 3, Sleman', university: 'UII', birthDate: '08-16' },
    ],
    meetings: [],
    activityPhotos: [],
  },
]

const demoUsers = [
  { id: 'u_jemaat', username: 'jemaat', role: 'jemaat' as const, name: 'Calvin Tanto', phone: '0812-1111-2222', journeyStageId: 'active' as const, careGroupId: 'cg1', memberId: 'm3' },
  { id: 'u_ketua', username: 'ketua', role: 'admin' as const, name: 'Andra Wijaya', phone: '0812-3456-7890', journeyStageId: 'leader' as const, careGroupId: 'cg1', memberId: 'm1' },
  { id: 'u_super', username: 'superadmin', role: 'super_admin' as const, name: 'Pdt. Budi Santoso', phone: '0812-9999-0000', journeyStageId: 'coach' as const, careGroupId: null, memberId: null },
  { id: 'u_coach', username: 'coach', role: 'coach' as const, name: 'Pdt. Yohanes Setiawan', phone: '0812-8888-3333', journeyStageId: 'coach' as const, careGroupId: null, memberId: null },
]

const eventsSeed = [
  { id: 'e1', date: '2026-08-12', time: '18:00', title: 'First Coaching', category: 'Coaching', location: 'Ruang 2, GKI Gejayan', note: 'Tiap Selasa', milestoneId: 'first' },
  { id: 'e2', date: '2026-08-13', time: '19:00', title: 'Pertemuan Care Group "Kasih Setia"', category: 'Care Group', location: 'Rumah Kel. Santoso', meetingId: 'mt3' },
  { id: 'e3', date: '2026-08-16', time: '07:00', title: 'Ibadah Minggu Pagi', category: 'Ibadah', location: 'Gedung Utama' },
  { id: 'e4', date: '2026-08-16', time: '09:30', title: 'Ibadah Multikultural', category: 'Ibadah', location: 'Youth Centre' },
  { id: 'e5', date: '2026-08-19', time: '18:00', title: 'First Coaching', category: 'Coaching', location: 'Ruang 2, GKI Gejayan', note: 'Tiap Selasa', milestoneId: 'first' },
  { id: 'e6', date: '2026-08-22', time: '09:00', title: 'Training Leader Care Group', category: 'Training', location: 'Aula Youth Centre', milestoneId: 'cgLeader' },
  { id: 'e7', date: '2026-08-23', time: '07:00', title: 'Ibadah Minggu Pagi', category: 'Ibadah', location: 'Gedung Utama' },
  { id: 'e8', date: '2026-08-27', time: '19:00', title: 'Second Coaching + Latihan Care Group', category: 'Coaching', location: 'Ruang 3, GKI Gejayan', milestoneId: 'second' },
  { id: 'e9', date: '2026-09-05', time: '09:00', title: 'Third Coaching', category: 'Training', location: 'Aula Youth Centre', milestoneId: 'third' },
  { id: 'e10', date: '2026-09-12', time: '09:00', title: 'Training Coach', category: 'Training', location: 'Aula Youth Centre', milestoneId: 'cgCoach' },
]

const announcementsSeed = [
  {
    id: 'a1',
    date: '2026-08-10',
    title: 'Pendaftaran Coach baru dibuka',
    body: 'Bagi Leader Care Group yang sudah aktif minimal 6 bulan, pendaftaran Training Coach dibuka sampai akhir Agustus. Daftar lewat admin CG masing-masing atau langsung ke sekretariat.',
    images: [{ id: 'a1-1', caption: 'Poster pendaftaran Training Coach' }],
  },
  {
    id: 'a2',
    date: '2026-08-05',
    title: 'Target 20 Care Group di 2027',
    body: 'Tim SDA mengajak seluruh jemaat untuk ambil bagian — 1 orang, 1 Care Group, 1 pelayanan. Berikut dokumentasi sosialisasi program di beberapa Care Group.',
    images: [
      { id: 'a2-1', caption: 'Sosialisasi di Care Group "Kasih Setia"' },
      { id: 'a2-2', caption: 'Sosialisasi di Care Group "Sukacita"' },
      { id: 'a2-3', caption: 'Antusiasme peserta First Coaching' },
    ],
  },
  {
    id: 'a3',
    date: '2026-07-28',
    title: 'Modul Second Coaching sudah tersedia',
    body: 'Modul dapat diambil di sekretariat atau diunduh lewat aplikasi ini.',
    images: [],
  },
]

const materiSeed = [
  {
    id: 'mat1',
    week: 'Minggu ke-1 Agustus',
    title: 'Bertumbuh dalam Firman',
    verse: 'Mazmur 1:2-3',
    summary: 'Renungan tentang kebiasaan merenungkan Firman setiap hari dan buah yang dihasilkannya.',
    questions: [
      'Apa kebiasaan rohani yang paling sulit kamu jaga konsistensinya?',
      'Ceritakan satu momen ketika Firman Tuhan menguatkanmu minggu ini.',
      'Apa satu langkah kecil yang bisa kamu ambil minggu ini untuk lebih dekat dengan Tuhan?',
    ],
    createdAt: '2026-08-10T00:00:00.000Z',
  },
  {
    id: 'mat2',
    week: 'Minggu ke-4 Juli',
    title: 'Melayani Bersama',
    verse: '1 Petrus 4:10',
    summary: 'Setiap orang menerima karunia yang berbeda-beda — bagaimana Care Group bisa menjadi tempat melayani bersama.',
    questions: [
      'Karunia apa yang kamu rasa Tuhan percayakan padamu?',
      'Bagaimana Care Group ini bisa melayani jemaat/komunitas di sekitar?',
    ],
    createdAt: '2026-08-04T00:00:00.000Z',
  },
  {
    id: 'mat3',
    week: 'Minggu ke-2 Juli',
    title: 'Bersekutu dalam Kasih',
    verse: 'Yohanes 13:34-35',
    summary: 'Kasih antar anggota Care Group adalah tanda pengenal murid Kristus.',
    questions: [
      'Bagaimana kamu bisa menunjukkan kasih pada anggota CG minggu ini?',
      'Siapa dalam CG ini yang perlu kamu hubungi/kunjungi?',
    ],
    createdAt: '2026-07-10T00:00:00.000Z',
  },
]

const prayersSeed = [
  { id: 'p1', name: 'Bunga Lestari', text: 'Mendoakan kesembuhan ibu saya yang sedang dirawat di rumah sakit.', category: 'Kesehatan', prayedCount: 12, date: '2026-08-09', isAnonymous: false },
  { id: 'p2', name: 'Calvin Tanto', text: 'Mohon doa untuk keputusan pekerjaan baru yang harus saya ambil bulan ini.', category: 'Pekerjaan', prayedCount: 7, date: '2026-08-08', isAnonymous: false },
  { id: 'p3', name: 'Anonim', text: 'Pergumulan keluarga — mohon dukungan doa agar ada pemulihan hubungan.', category: 'Keluarga', prayedCount: 20, date: '2026-08-06', isAnonymous: true },
  { id: 'p4', name: 'Felicia Halim', text: 'Bersyukur untuk kelulusan sidang skripsi minggu lalu, mohon doa untuk langkah selanjutnya.', category: 'Syukur', prayedCount: 15, date: '2026-08-04', isAnonymous: false },
]

const renunganSeed = [
  {
    id: 'rh1',
    date: '2026-08-13',
    title: 'Setia dalam Perkara Kecil',
    verse: 'Lukas 16:10',
    verseText: 'Siapa setia dalam perkara-perkara kecil, ia setia juga dalam perkara-perkara besar.',
    imageCaption: 'Ilustrasi renungan hari ini',
    text: [
      'Seorang petani muda pernah bertanya kepada gurunya, mengapa ia harus repot-repot mencabuti rumput liar di sudut ladang yang paling kecil dan jarang dilewati orang. "Toh tidak ada yang melihat," katanya. Sang guru menjawab, "Bukan ladangnya yang sedang diuji, tapi hatimu — apakah kamu bekerja untuk dilihat orang, atau karena kamu mengasihi pekerjaanmu."',
      'Yesus mengajarkan prinsip yang sama dalam Lukas 16:10 — "Siapa setia dalam perkara-perkara kecil, ia setia juga dalam perkara-perkara besar; dan siapa tidak jujur dalam perkara-perkara kecil, ia juga tidak jujur dalam perkara-perkara besar." Kesetiaan bukan soal besar-kecilnya tanggung jawab yang kita pegang, melainkan soal konsistensi hati — apakah kita tetap jujur dan bertanggung jawab ketika tidak ada seorang pun yang mengawasi.',
      'Banyak dari kita berdoa meminta tanggung jawab besar, pelayanan yang berdampak luas, atau posisi yang berpengaruh. Namun Tuhan sering kali menguji kita terlebih dahulu lewat hal-hal kecil: datang tepat waktu ke persekutuan, menepati janji sederhana, jujur dalam laporan keuangan CG yang nilainya tidak seberapa, atau setia mendoakan satu nama di pokok doa setiap hari. Bagaimana kita memperlakukan hal-hal kecil ini menunjukkan siapa kita yang sebenarnya.',
      'Hari ini, mungkin tidak ada tepuk tangan atau pengakuan atas apa yang kamu kerjakan. Tidak apa-apa. Tuhan yang melihat hati sedang mencatat kesetiaanmu, dan Ia sedang mempersiapkanmu untuk perkara-perkara yang lebih besar — pada waktu-Nya.',
    ],
    audioLabel: 'Dengarkan (5:12)',
    prayerGuide: 'Bapa, ajar aku setia dalam hal-hal kecil hari ini — dalam pekerjaan, perkataan, dan waktu teduhku bersama-Mu. Amin.',
    likes: 8,
  },
  {
    id: 'rh2',
    date: '2026-08-12',
    title: 'Damai yang Melampaui Akal',
    verse: 'Filipi 4:7',
    verseText: 'Damai sejahtera Allah, yang melampaui segala akal, akan memelihara hati dan pikiranmu dalam Kristus Yesus.',
    imageCaption: 'Ilustrasi renungan',
    text: [
      'Beberapa waktu lalu, seorang jemaat bercerita bagaimana ia menghabiskan hampir semalam suntuk mencemaskan hasil pemeriksaan kesehatan yang akan keluar esok harinya. Ia berdoa, tapi terus memikirkan segala kemungkinan terburuk. Baru menjelang subuh ia menyadari, ia sudah membawa kekuatirannya dalam doa berkali-kali, tapi belum pernah benar-benar melepaskannya.',
      'Paulus menulis dari dalam penjara, situasi yang jauh lebih genting dari kekuatiran sehari-hari kita, namun ia menuliskan Filipi 4:6-7: "Janganlah hendaknya kamu kuatir tentang apapun juga, tetapi nyatakanlah dalam segala hal keinginanmu kepada Allah dalam doa dan permohonan dengan ucapan syukur. Damai sejahtera Allah, yang melampaui segala akal, akan memelihara hati dan pikiranmu dalam Kristus Yesus."',
      'Perhatikan urutannya: doa dan permohonan disertai ucapan syukur — bukan sekadar menyerahkan masalah, tapi juga bersyukur di tengah masalah itu. Ucapan syukur mengubah fokus kita dari besarnya masalah kepada besarnya Tuhan yang kita percaya. Hasilnya bukan jawaban instan atas semua pertanyaan kita, melainkan damai sejahtera yang menjaga — sesuatu yang tidak bisa dijelaskan akal sehat, tapi nyata dirasakan hati yang percaya.',
      'Apa yang sedang kamu kuatirkan hari ini? Alih-alih memikirkannya berulang-ulang, cobalah menuliskannya sebagai doa, sertakan satu hal yang bisa kamu syukuri di tengah situasi itu, lalu percayakan sisanya kepada Tuhan.',
    ],
    audioLabel: 'Dengarkan (4:45)',
    prayerGuide: 'Tuhan, hari ini aku menyerahkan kekuatiranku pada-Mu. Jagalah hati dan pikiranku dengan damai sejahtera-Mu. Amin.',
    likes: 14,
  },
  {
    id: 'rh3',
    date: '2026-08-11',
    title: 'Kekuatan dari Firman',
    verse: 'Mazmur 119:105',
    verseText: 'Firman-Mu itu pelita bagi kakiku dan terang bagi jalanku.',
    imageCaption: 'Ilustrasi renungan',
    text: [
      'Sebelum ada lampu senter, orang-orang berjalan malam hari dengan pelita kecil yang diikat di kaki atau dibawa di tangan. Cahayanya tidak jauh — hanya cukup untuk melihat beberapa langkah di depan, tidak sampai ke ujung jalan. Untuk sampai ke tujuan, orang harus terus melangkah, percaya bahwa cahaya berikutnya akan muncul begitu langkah berikutnya diambil.',
      'Pemazmur menuliskan gambaran ini dalam Mazmur 119:105 — "Firman-Mu itu pelita bagi kakiku dan terang bagi jalanku." Bukan lampu sorot yang menerangi seluruh jalan sekaligus, tapi pelita yang cukup untuk langkah berikutnya. Ini mengajarkan kita sesuatu yang penting tentang bagaimana Tuhan memimpin: Ia jarang menunjukkan seluruh rencana-Nya sekaligus, tapi Ia selalu memberi cukup terang untuk langkah yang ada di depan kita hari ini.',
      'Banyak dari kita ingin tahu seluruh jalan sebelum melangkah — bagaimana kelanjutan pekerjaan, bagaimana masa depan pelayanan, bagaimana ujung dari pergumulan yang sedang dihadapi. Firman Tuhan tidak selalu menjawab semua itu sekaligus. Tapi Ia menjanjikan cukup terang untuk hari ini, cukup hikmat untuk keputusan yang harus diambil sekarang, cukup kekuatan untuk melangkah satu langkah lagi.',
      'Mungkin kamu sedang berada di titik gelap, tidak tahu apa yang akan terjadi bulan depan atau tahun depan. Firman Tuhan mengundangmu bukan untuk melihat seluruh jalan, tapi untuk percaya dan melangkah — satu ayat, satu hari, satu langkah pada satu waktu.',
    ],
    audioLabel: 'Dengarkan (3:58)',
    prayerGuide: 'Bapa, jadikan Firman-Mu pelita yang menuntun setiap langkahku hari ini. Amin.',
    likes: 5,
  },
]

const pelayananCheckinsSeed = [
  { id: 'pc1', memberId: 'm6', careGroupId: 'cg1', roleName: 'Komisi Pemuda', date: '2026-08-02', note: 'Ibadah Imersif' },
  { id: 'pc2', memberId: 'm9', careGroupId: 'cg2', roleName: 'Komisi Pemuda', date: '2026-08-02', note: 'Ibadah Multikultural' },
  { id: 'pc3', memberId: 'm3', careGroupId: 'cg1', roleName: 'Usher', date: '2026-08-09', note: 'Ibadah KBU pukul 07.00' },
  { id: 'pc4', memberId: 'm4', careGroupId: 'cg1', roleName: 'Usher', date: '2026-08-09', note: 'Ibadah KBU pukul 07.00' },
  { id: 'pc5', memberId: 'm5', careGroupId: 'cg1', roleName: 'Usher', date: '2026-08-02', note: null },
  { id: 'pc6', memberId: 'm7', careGroupId: 'cg1', roleName: 'Multimedia', date: '2026-08-09', note: 'Siaran ibadah' },
  { id: 'pc7', memberId: 'm10', careGroupId: 'cg2', roleName: 'Multimedia', date: '2026-08-09', note: null },
  { id: 'pc8', memberId: 'm2', careGroupId: 'cg1', roleName: 'Tim Doa', date: '2026-08-02', note: null },
  { id: 'pc9', memberId: 'm12', careGroupId: 'cg3', roleName: 'Tim Doa', date: '2026-08-02', note: null },
  { id: 'pc10', memberId: 'm1', careGroupId: 'cg1', roleName: 'Leksionari', date: '2026-08-09', note: 'Pembacaan Alkitab' },
  { id: 'pc11', memberId: 'm8', careGroupId: 'cg2', roleName: 'Tim Bunga', date: '2026-07-26', note: null },
  { id: 'pc12', memberId: 'm11', careGroupId: 'cg3', roleName: 'Ibadah KBU', date: '2026-08-09', note: null },
]

async function resetDatabase(): Promise<void> {
  await prisma.$transaction(async (tx) => {
    await tx.auditLog.deleteMany()
    await tx.prayerPrayed.deleteMany()
    await tx.prayer.deleteMany()
    await tx.renunganComment.deleteMany()
    await tx.renunganLike.deleteMany()
    await tx.renungan.deleteMany()
    await tx.bibleReadingCheckin.deleteMany()
    await tx.growthDate.deleteMany()
    await tx.otherTraining.deleteMany()
    await tx.invitation.deleteMany()
    await tx.pelayananCheckin.deleteMany()
    await tx.serviceApplication.deleteMany()
    await tx.transferRequest.deleteMany()
    await tx.attendance.deleteMany()
    await tx.event.deleteMany()
    await tx.meeting.deleteMany()
    await tx.activityPhoto.deleteMany()
    await tx.user.updateMany({ data: { memberId: null, careGroupId: null } })
    await tx.careGroup.updateMany({ data: { leaderMemberId: null, coachId: null } })
    await tx.refreshToken.deleteMany()
    await tx.user.deleteMany()
    await tx.member.deleteMany()
    await tx.careGroup.deleteMany()
    await tx.pendingRegistration.deleteMany()
    await tx.materi.deleteMany()
    await tx.announcement.deleteMany()
  })
}

async function main(): Promise<void> {
  const passwordHash = await hashPassword(DEMO_PASSWORD)

  await resetDatabase()

  // Quick sanity check: every seeded pelayanan role must exist in the catalog.
  for (const checkin of pelayananCheckinsSeed) {
    if (!PRESENSI_PELAYANAN_LIST.includes(checkin.roleName)) {
      throw new Error(`Seed presensi role tidak dikenal: ${checkin.roleName}`)
    }
  }

  await prisma.$transaction(
    async (tx) => {
      // 1. Care Groups (without circular leader/coach links yet)
      for (const group of careGroupsSeed) {
        await tx.careGroup.create({
          data: {
            id: group.id,
            code: group.code,
            name: group.name,
            quote: group.quote,
            description: '',
            category: group.category,
            meetingDay: group.meetingDay,
            meetingTime: group.meetingTime,
            meetingLocation: group.meetingLocation,
            frequency: group.frequency,
            pengurusJobdesk: [
              'Membantu Leader menghidupkan Care Group dengan berbagai kegiatannya.',
              'Menyiapkan tempat dan konsumsi pertemuan.',
              'Mengingatkan jadwal dan menyambut anggota baru.',
            ],
          },
        })
      }

      // 2. Members
      for (const group of careGroupsSeed) {
        for (const member of group.members) {
          await tx.member.create({
            data: {
              id: member.id,
              careGroupId: group.id,
              name: member.name,
              initials: initialsOf(member.name),
              role: member.role,
              phone: canonicalPhone(member.phone),
              address: member.address,
              university: member.university,
              birthDate: member.birthDate,
            },
          })
        }
      }

      // 3. Users
      for (const user of demoUsers) {
        await tx.user.create({
          data: {
            id: user.id,
            username: user.username,
            name: user.name,
            initials: initialsOf(user.name),
            phone: canonicalPhone(user.phone),
            passwordHash,
            role: user.role,
            journeyStageId: user.journeyStageId,
            careGroupId: user.careGroupId,
            memberId: user.memberId,
          },
        })
      }

      // 4. Wire leader + coach links
      for (const group of careGroupsSeed) {
        await tx.careGroup.update({
          where: { id: group.id },
          data: {
            leaderMemberId: group.leaderId,
            coachId: group.coachId,
          },
        })
      }

      // 5. Meetings + attendance
      for (const group of careGroupsSeed) {
        for (const meeting of group.meetings) {
          await tx.meeting.create({
            data: {
              id: meeting.id,
              careGroupId: group.id,
              date: d(meeting.date),
              topic: meeting.topic,
              description: '',
            },
          })
          const memberIds = Object.keys(meeting.attendance)
          if (memberIds.length > 0) {
            await tx.attendance.createMany({
              data: memberIds.map((memberId) => ({
                meetingId: meeting.id,
                memberId,
                present: Boolean(meeting.attendance[memberId as keyof typeof meeting.attendance]),
                note: meeting.attendanceNotes[memberId as keyof typeof meeting.attendanceNotes] ?? null,
              })),
            })
          }
        }
        for (const photo of group.activityPhotos) {
          await tx.activityPhoto.create({
            data: {
              id: photo.id,
              careGroupId: group.id,
              caption: photo.caption,
              date: d(photo.date),
            },
          })
        }
      }

      // 6. Events
      for (const event of eventsSeed) {
        await tx.event.create({
          data: {
            id: event.id,
            date: d(event.date),
            time: event.time,
            title: event.title,
            category: event.category,
            location: event.location,
            note: event.note ?? null,
            milestoneId: event.milestoneId ?? null,
            meetingId: 'meetingId' in event ? (event.meetingId as string) : null,
          },
        })
      }

      // 7. Materi + announcements
      for (const materi of materiSeed) {
        await tx.materi.create({
          data: {
            id: materi.id,
            week: materi.week,
            title: materi.title,
            verse: materi.verse,
            summary: materi.summary,
            questions: materi.questions,
            createdAt: new Date(materi.createdAt),
          },
        })
      }
      for (const announcement of announcementsSeed) {
        await tx.announcement.create({
          data: {
            id: announcement.id,
            date: d(announcement.date),
            title: announcement.title,
            body: announcement.body,
            images: announcement.images,
          },
        })
      }

      // 8. Prayers (seed prayers have no stored author; anonymous ones carry no name/author)
      for (const prayer of prayersSeed) {
        await tx.prayer.create({
          data: {
            id: prayer.id,
            authorId: null,
            name: prayer.isAnonymous ? 'Anonim' : prayer.name,
            text: prayer.text,
            category: prayer.category,
            prayedCount: prayer.prayedCount,
            date: d(prayer.date),
            careGroupId: null,
            isAnonymous: prayer.isAnonymous,
          },
        })
      }

      // 9. Renungan + seed comment
      for (const renungan of renunganSeed) {
        await tx.renungan.create({
          data: {
            id: renungan.id,
            date: d(renungan.date),
            title: renungan.title,
            verse: renungan.verse,
            verseText: renungan.verseText,
            imageCaption: renungan.imageCaption,
            text: renungan.text,
            audioLabel: renungan.audioLabel,
            prayerGuide: renungan.prayerGuide,
            likes: renungan.likes,
          },
        })
      }
      await tx.renunganComment.create({
        data: {
          id: 'c1',
          renunganId: 'rh1',
          userId: null,
          memberName: 'Bunga Lestari',
          text: 'Amin, menguatkan sekali pagi ini 🙏',
          date: d('2026-08-13'),
        },
      })

      // 10. Reading check-ins (26 days for Andra, 5 days for Calvin)
      const checkins = [
        ...Array.from({ length: 26 }, (_, i) => ({
          id: `br-u_ketua-${i}`,
          userId: 'u_ketua',
          date: d(shiftDate(TODAY, -i)),
        })),
        ...Array.from({ length: 5 }, (_, i) => ({
          id: `br-u_jemaat-${i}`,
          userId: 'u_jemaat',
          date: d(shiftDate(TODAY, -i)),
        })),
      ]
      await tx.bibleReadingCheckin.createMany({ data: checkins })

      // 11. Growth dates + other training
      const growthDates: Record<string, Record<string, string | null>> = {
        u_ketua: { first: '2025-02-04', second: '2025-04-18', third: '2025-09-12', cgLeader: '2026-01-20', cgCoach: null },
        u_jemaat: { first: '2025-05-10', second: '2025-07-22', third: null, cgLeader: null, cgCoach: null },
      }
      for (const [userId, milestones] of Object.entries(growthDates)) {
        for (const [milestoneId, date] of Object.entries(milestones)) {
          await tx.growthDate.create({
            data: {
              userId,
              milestoneId,
              date: date ? d(date) : null,
            },
          })
        }
      }
      await tx.otherTraining.create({
        data: {
          id: 'ot1',
          userId: 'u_ketua',
          name: 'Pelatihan Konseling Dasar',
          date: d('2025-11-02'),
        },
      })

      // 12. Invitations
      await tx.invitation.createMany({
        data: [
          { id: 'inv1', memberId: 'm1', careGroupId: 'cg1', invitedName: 'Reza Pratama', date: d('2026-07-20') },
          { id: 'inv2', memberId: 'm1', careGroupId: 'cg1', invitedName: 'Sari Wulandari', date: d('2026-08-01') },
        ],
      })

      // 13. Service applications
      await tx.serviceApplication.createMany({
        data: [
          {
            id: 'sa1',
            memberId: 'm6',
            userId: null,
            memberName: 'Felicia Halim',
            careGroupId: 'cg1',
            roleId: 'greeter',
            roleName: 'Greeter',
            reason: 'Saya senang menyambut orang baru dan ingin lebih terlibat melayani di ibadah Minggu.',
            availability: 'Bisa hadir tiap Minggu pagi, kadang berhalangan kalau ada acara kampus.',
            date: d('2026-08-07'),
            reviewed: false,
          },
          {
            id: 'sa2',
            memberId: 'm9',
            userId: null,
            memberName: 'Indra Kusuma',
            careGroupId: 'cg2',
            roleId: 'pengurus',
            roleName: 'Pengurus Care Group',
            reason: 'Sudah setahun aktif di CG dan ingin membantu Leader mengatur kegiatan.',
            availability: 'Sibuk kerja Senin–Jumat, akhir pekan cenderung longgar.',
            date: d('2026-08-05'),
            reviewed: true,
            reviewedAt: new Date('2026-08-06T00:00:00.000Z'),
          },
        ],
      })

      // 14. Pelayanan check-ins
      await tx.pelayananCheckin.createMany({
        data: pelayananCheckinsSeed.map((checkin) => ({
          id: checkin.id,
          memberId: checkin.memberId,
          userId: null,
          careGroupId: checkin.careGroupId,
          roleName: checkin.roleName,
          date: d(checkin.date),
          note: checkin.note,
        })),
      })

      // 15. Pending registrations
      await tx.pendingRegistration.createMany({
        data: [
          { id: 'pend1', name: 'Rina Wijayanti', phone: canonicalPhone('0812-7000-1122'), date: d('2026-08-11') },
          { id: 'pend2', name: 'Yusuf Hartono', phone: canonicalPhone('0812-7000-3344'), date: d('2026-08-12') },
        ],
      })
    },
    { timeout: 30_000 },
  )

  console.log('Seed selesai.')
  console.log('Akun demo (semua kata sandi: demo123):')
  for (const user of demoUsers) {
    console.log(`  - ${user.role.padEnd(11)} ${user.phone}  (${user.name})`)
  }
}

main()
  .catch((error) => {
    console.error(error)
    process.exitCode = 1
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
