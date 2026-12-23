# PRD — Care Group App (Shema) — GKI Gejayan

> **Living document.** This file is updated every time a new requirement comes in.
> Before implementing a new request, check it against this document for conflicts
> with existing decisions. If a conflict is found, it is surfaced to the user
> before any code changes are made — see **Decision Log** for how prior conflicts
> were resolved.
>
> Companion file: [changes.md](changes.md) logs *what shipped* per request.
> This file describes *what the product currently is and is meant to be*.

Last updated: 2026-12-23 (mobile cleanup legacy mock + finalisasi — Decision Log #36)

---

## Cara Membaca Dokumen Ini

Dokumen ini ditulis supaya bisa dipahami walau bukan oleh developer. Tiap
fitur di **Bagian 5 (Rincian Fitur)** ditandai status-nya:

- ✅ **Sudah Ada** — bisa dipakai di aplikasi sekarang, sudah dicoba jalan.
- 🟡 **Sebagian** — sebagian dari fitur ini sudah ada, sebagian lagi belum.
- 🚧 **Belum Ada (Direncanakan)** — baru permintaan/rencana, belum dibangun.

Kalau tidak ada tanda sama sekali, artinya fitur itu ✅ sudah ada. **Bagian 6
(Struktur Data)** dan **Bagian 7 (Catatan Keputusan)** lebih teknis (menyebut
nama file/kode) — ditujukan untuk developer yang melanjutkan proyek ini,
boleh dilewati oleh pembaca non-teknis.

---

## 1. Product Overview

A frontend-only, lo-fi/mockup web app for **Tim Sumber Daya Aktifis (SDA)**, GKI
Gejayan's ministry-mobilization program. The app's visible brand is **Shema**
(per source deck: "Aplikasi Shema") — shown as the app-identity label in the
sidebar, mobile top bar, Login/Register, Profil footer, and the page title;
"Care Group" remains the correct name for the small-group feature itself and
is unchanged everywhere it's used that way (Decision Log #10). No backend —
all data is in-memory mock data
seeded on load and persisted to `localStorage` per browser, so the app is
stateful across reloads but not shared across devices/users.

Core mission line (from source materials): *"1 orang, 1 Care Group, 1
pelayanan"* — every congregant belongs to one Care Group (small group) and
serves in one ministry role.

Design direction: intentionally lo-fi/wireframe — warm neutral palette + one
terracotta accent, minimal decoration, functional over polished. Responsive:
sidebar nav on desktop, bottom tab bar + top bar on mobile. (A separate,
static hi-fi visual exploration of every screen below exists in
`full_design/` — Decision Log #18 — and a second one, matched 1:1 to the
current lo-fi app and using the logo palette, in `full_design_v3/` — Decision
Log #20 — and a React hi-fi build of the same app, with the same layout and
data, in `hifi/` — Decision Log #21. The app in `src/`, described throughout
the rest of this document, stays lo-fi.)

## 2. Roles

| Role (internal key) | Label shown in UI | Description |
|---|---|---|
| `jemaat` | Anggota | Regular member/congregant. Default role for anyone who self-registers. |
| `admin` | Ketua Komsel | Leader of one specific Care Group. Manages that group's members, attendance, applications, schedule. **As of Decision Log #15, a single Care Group can have more than one `admin` account at once** — a member promoted all the way to "Kandidat Leader" (§5.9) gains a real `admin` account scoped to that same group (a co-leader), alongside the group's original/named Leader. |
| `coach` | Coach | Oversees several Care Groups (a "head of Leader") — one Coach per CG (`careGroup.coachId`, assigned by Super Admin), not a member of the groups they coach. Own panel (§5.11); no `careGroupId` of their own (same pattern as `super_admin`). |
| `super_admin` | Super Admin | Org-wide admin. Manages all Care Groups, renungan content, events, and can move members between groups. |

A user's role is fixed at the account level (not switchable by the user). One
demo account per role exists — see `src/data/mockData.js` → `demoUsers`
(trimmed from 5 to 3 per Decision Log #12; the two removed `jemaat` variants
existed to preview membership-threshold nuance that's no longer relevant now
that every account is created already-in-a-CG).

## 3. Auth & Onboarding

- **Login**: by **Nomor WA (phone number)** + password. Username-based login was
  replaced by phone-based login per explicit request (see Decision Log #4).
- **Self-registration is approval-based, not instant.** `/register` collects
  only **Nama Lengkap + Nomor WA** (no password — see Decision Log #3 for why
  the form stays minimal) and creates a **pending** entry
  (`pendingRegistrations`), showing a "menunggu persetujuan admin"
  confirmation. No account exists yet — the phone/password combo doesn't
  work at `/login` until a Super Admin approves it (§5.10): approval picks a
  Care Group, auto-generates a password (shown once to the admin to relay),
  creates the real account, and adds the person as a CG member — all in one
  step (`approvePendingRegistration()`). A "Tolak" (reject) action just
  discards the pending entry.
- **Every account is placed into a Care Group at the moment it starts
  existing** — there is no more "registered but unplaced" `jemaat` state
  (Decision Log #12, **reverses** the original §3/§8 design). `createUser()`
  (used by both the approval flow and Super Admin's direct "Buat User Baru")
  refuses to create a `jemaat` account without a `careGroupId`.
- The pre-app procedure described in the source deck (dedicated SDA info page
  on the church website, contacting a WA admin, admin qualifying the lead
  before handing them app credentials) is **out of scope** — explicitly
  skipped per Decision Log #1. The approval step above is this app's own
  in-app substitute for that qualification step, not a re-introduction of it.

## 4. Navigation (Information Architecture)

### Member (`jemaat`)
Bottom nav / sidebar, in order:
1. **Home**
2. **Program CG** (Care Group)
3. **Temu Firman** (dulu "Baca Alkitab"; `/temu-firman`, `/baca-alkitab` masih mengarah ke sini)
4. **Presensi** (Pelayanan)
5. **Profil**

**Jadwal** and **Doa** are currently **hidden from the member nav** (Decision
Log #6) — routes still exist and still work for staff roles, but no nav entry
or Home-page shortcut is shown to `jemaat`. This is explicitly temporary
("dulu") — final treatment (delete vs. relocate vs. keep as extra tab) is
still pending further detail from the user (see §9 Open Items).

### Ketua Komsel (`admin`)
Same base nav as member **plus Jadwal** (Doa removed specifically for this
role per explicit request — Decision Log #15), plus an **Admin** entry
(→ `/admin`) hosting `KetuaKomselPanel`.

### Super Admin (`super_admin`)
Same base nav as member **plus Jadwal and Doa** (unaffected by the Leader-only
change above), plus an **Admin** entry (→ `/admin`) hosting `SuperAdminPanel`.

### Coach (`coach`)
Same nav shape as Super Admin (full base nav + Jadwal + Doa + **Admin** entry),
but the Admin entry hosts `CoachPanel` (§5.11) instead — scoped to only the
Care Groups this Coach is assigned to, not every CG.

### Routes not in any nav
- `/tentang` — reached via a link from Profil. Shows SDA role glossary +
  (for eligible members) the "Ajukan Pelayanan" application form.
- `/login`, `/register` — public, unauthenticated.

## 5. Feature Specs

### 5.1 Home (`/`)
Role-specific dashboard.

- **Member view** (susunan revisi v3, §5.12): **header** — sapaan di kiri atas;
  kanan atas **lonceng notifikasi** (jumlah + daftar yang diturunkan dari data
  yang ada), **streak kehadiran komsel berlogo akar** (ketuk → penjelasan), dan
  **ikon keluar** (konfirmasi: keluar dari sesi, data tetap tersimpan). Lalu
  **Kehadiran Belum Lengkap** (Ketua Komsel saja, §5.9), kartu **Temu
  Firman** (diletakkan *sebelum* info Care Group), **grid ikon bulat** menu
  (Temu Firman, Care Group, Presensi, Pelayanan/Jadwal, Profil/Panel Admin, Q&A,
  Pengaturan, Tentang SDA), strip **Faithful Journey** bergambar (ketuk →
  penjelasan + tangga), stepper Perjalanan Pelayanan, kartu member Care Group,
  Pertemuan Berikutnya, Pengumuman, lalu **Warta Jemaat / Contact Us / Q&A /
  Kegiatan CG Terbaru** (lihat di bawah). Kartu streak terpisah dan kartu
  "Saat Teduh" lama sudah tidak ada. Pokok Doa tidak punya pintasan di Home
  Ketua Komsel (Decision Log #15). Deskripsi profil CG tampil di `/komsel`,
  bukan Home (Decision Log #16).
- **No-group member view**: header, kartu Temu Firman, sambutan, ikon menu,
  Faithful Journey, stepper, pengumuman (Baca Alkitab/Temu Firman tidak butuh CG).
- **Super Admin view**: header (tanpa streak), Temu Firman, ikon menu, statistik
  org (jumlah CG, peserta, agenda), kartu "Perlu tindakan" (pendaftar baru +
  permintaan pindah CG), ringkasan **Rekap Pelayanan Member** (§5.10), daftar CG,
  pengumuman.
- **Coach view**: header, Temu Firman, ikon menu, ringkasan jumlah CG binaan
  (sebelumnya jatuh ke tampilan "belum punya CG" yang tidak sesuai).
- **Temu Firman di Home** (`TemuFirmanCard`) membaca `renunganList[0]` +
  `bibleReadingCheckins` (ayat, judul, status selesai) — menggantikan
  `SaatTeduhCard`.
- **Contact Us / Warta Jemaat / Kegiatan CG Terbaru** (`ChurchInfoSection`,
  main member Home only): "Warta Jemaat" is an honestly-labeled "Segera
  hadir" row (no real destination exists, so no fake link); "Contact Us"
  lists the member's own CG leader as a real `tel:` link plus static
  `churchContacts` seed entries; "Kegiatan CG Terbaru" is a placeholder
  photo gallery from the CG's own `activityPhotos` field (hidden if empty,
  as `cg3` currently has none).
- **Pengumuman (announcements)** is a single shared component
  (`AnnouncementsCard`) used across all three Home variants above. Tapping
  an announcement opens a bottom sheet (`components/BottomSheet.jsx`) with
  its full date, body, and — if `images` is non-empty — a horizontally
  scrollable photo gallery with a page counter. No real photo assets exist
  in the mockup; each is a labeled placeholder tile.

### 5.2 Program Care Group (`/komsel`) — "Sub Menu 3: Program Shema Care Group"
Sejak revisi v3 bukan lagi tab, melainkan **grid ikon** — **Info Umum, Jobdesk Peran, Anggota, Kehadiran, Pertumbuhanku, Materi** — dan penjelasan lengkap tiap bagian muncul di bottom sheet setelah ikon diketuk (`?tab=<id>` tetap bisa membuka bagian tertentu). **Jobdesk Peran** kini bagian sendiri dan memuat **Pengurus CG** yang isinya diatur Leader (`careGroup.pengurusJobdesk`, bawaan `defaultPengurusJobdesk`).

**No-group view** (super admin, coach, or a member not yet placed): shows only
the Info Umum and Jobdesk Peran content, no icon grid.

- **Info Umum** *(Sub Menu 3a)* — static reference content: CG definition,
  capacity rule (min 4 / max 15, expected to split above that), naming rule
  (KKNN code: 2-digit category code + 2-digit sequence), how-to-join steps,
  role jobdesks (Anggota / Calon Leader / Kandidat Leader / Leader), training
  cadence note (First/Second Coaching weekly, other trainings quarterly), and
  a directory of **all** Care Groups with code + member count + a
  color-coded capacity badge (coklat = under 4 members, merah = at/over 15
  and ready to split, hijau = healthy).
- **Anggota** *(part of Sub Menu 3b)* — upcoming-birthdays card (next 30
  days, computed from each member's `MM-DD` birth date) + full member list
  with role badges.
- Group header (always visible, all tabs) shows: category, quote/motto, code,
  leader + pengurus count, meeting schedule/location, capacity badge, and an
  **average-attendance badge** (coklat <50%, hijau muda 50–80%, hijau tua
  >80%, computed across all past meetings × all members).
- **Kehadiran** — full meeting history, paginated: the 2 most recent
  meetings show by default, "Tampilkan lebih banyak" reveals the rest
  (Decision Log #11 — supersedes the earlier last-7-days-only rule).
  Leader/admin roles can tap a member row to toggle attendance; members see
  read-only status. Spec requirement "diisi oleh leader, member read only"
  (Sub Menu 3c) is satisfied. Each meeting's member list also tags whoever
  holds the "Leader" role with a badge next to their name.
- **Pertumbuhanku** *(Sub Menu 3c)* — three individual progress mechanisms,
  all self-scoped to the logged-in member within this CG:
  1. **Status Pertumbuhan** — rolling-window attendance-tier ladder (`cgGrowthTiers`
     in mockData): Mulai Bertumbuh (4×/3mo) → Bertumbuh (10–12×/6mo) →
     Bertumbuh Kuat (20–24×/1yr) → Bertumbuh Sehat (60–72×/3yr) → Bertumbuh
     Kokoh (73×/3yr, "di atas itu semua").
  2. **Beranting** — self-reported "who did I invite to join a CG" log +
     its own tier ladder (`invitationTiers`): Mulai Beranting (2/3mo) →
     Beranting (4/6mo) → Beranting Lebat (8/1yr) → Beranting Sehat (9/3yr).
     Colors for this ladder were not specified in source material; the app
     mirrors the coklat→kuning→merah→hijau visual language used elsewhere
     for consistency (a judgment call, not a literal spec).
  3. **Peningkatan Peran** — read-only stepper over
     Member → Member Aktif → Melayani CG/Pengurus CG → Calon Leader →
     Kandidat Leader → Leader, derived from the member's current CG role
     field. "Calon Leader" and "Kandidat Leader" are now reachable — the
     Leader can assign them from the Ketua Komsel panel's Peserta Komsel
     tab, one stage at a time (§5.9). Reaching "Leader" itself is still
     Super Admin-only (Komsel tab's leader-reassignment dropdown, §5.10).
- **Materi** — devotional/discussion material list (pre-existing feature,
  unchanged), expandable per item with discussion questions.

All three tier ladders (Baca Alkitab, Status Pertumbuhan, Beranting) share one
generic engine: `computeTierStats()` (`src/utils/tiers.js`) and shared UI
(`TierStatusCard` / `TierLadderCard` in `src/components/TierProgress.jsx`).

### 5.3 Temu Firman / Word Encounter (`/temu-firman`) — dulu "Program Baca Alkitab Harian"
*(Revisi v3: Saat Teduh + Baca Alkitab digabung dan diganti nama. Halaman kini membuka langsung dengan **ayat** lalu **renungan hari ini** (tampil di halaman, bukan lagi daftar → sheet); renungan sebelumnya tetap daftar → bottom sheet. "Tangga penghargaan" diganti **Faithful Journey** bergambar — lihat §5.12. Bagian di bawah ini sebagian besar masih berlaku.)*
*(Sub Menu 2)*. Personal, **not** dependent on Care Group membership (a
brand-new registrant can use this from day one).

- **List → detail pattern**: the main page shows a plain summary row per
  renungan (title, verse, like/comment counts, a "Selesai" badge if already
  checked in that day). Tapping it opens a detail bottom sheet
  (`BottomSheet.jsx`, shared with Pengumuman) with the full content: an
  image placeholder, full text, verse, Penuntun Doa (prayer guide), the
  audio-toggle affordance ("Dengarkan" — simulated, no real audio asset),
  and like/comment/share. **The audio control only exists in the detail
  view**, never in the summary list.
- Renungan `text` is a **paragraph array** (not one long string) — each
  seeded renungan is a real-length devotional (~4 paragraphs: illustration,
  verse exposition, application, closing thought), matching the length of
  an actual daily devotional rather than a one-line placeholder.
- Like / comment / share. Share copies a link to the clipboard. **Comments
  are capped at one per person per renungan** — the form is replaced with a
  "sudah memberi komentar" notice after use.
- "Tandai Selesai Saat Teduh" is **gated on reading to the end**: the button
  stays disabled (locked, "Baca sampai selesai untuk menandai") until the
  member scrolls the detail sheet's content to the bottom. Content short
  enough to not require scrolling auto-unlocks on open. One self-check-in
  per calendar day, idempotent (button becomes a disabled "sudah selesai"
  state once used).
- Running total of days read, plus the achievement ladder (`readingTiers`,
  kini ditampilkan sebagai tangga di dalam kartu **Perjalanan Berakar**):
  Mulai Berakar (25/mo, coklat) → Berakar (75–90/3mo, kuning/merah) →
  Berakar Dalam (300–360/1yr) → Berakar Kuat (900–1080/3yr) → Berakar Kokoh
  (>1080/3yr, hijau) — thresholds and colors are exact per source spec.
- Past days browsable below the "today" row, same list → detail pattern
  (no "Tandai Selesai" action on past days, matching the original design).

### 5.4 Presensi Pelayanan (`/presensi`)
Self check-in for ministry service (distinct from CG meeting attendance).
Member picks a pelayanan **bidang** (dari `presensiPelayananGroups`: Ibadah KBU/Ekspresif/Inovatif/Impresif/Imersif; Leksionari, Usher, Tim Doa, Tim Bunga, Multimedia, E-ministry; Komisi Anak/Remaja/Pemuda/Dewasa Muda/Dewasa — revisi v3; "Ajukan Pelayanan" masih memakai `pelayananRoles` peran SDA), a **date** (defaults
to today, capped at today — can't log service that hasn't happened yet), and
an optional note, then submits. History list below. Requires CG membership
(shows an empty-state otherwise). Mirrored read-only view in the Ketua Komsel
panel for that leader's own group.

### 5.5 Pokok Doa (`/doa`) — staff-only nav for now
Prayer wall: submit a request (name optional → "Anonim"), category, browse
others' requests, "Doakan" button increments a prayed-count once per viewer
per request.

**Mobile (`mobile/`) refinement (Decision Log #24):** the form has a
**"Kirim sebagai anonim" toggle, on by default**; an anonymous request never
stores the author's name and the list shows "Anonim". Each request also
records the author's Care Group (`careGroupId`). Visibility is unchanged —
Super Admin and Coach only (the route is guarded in the app; the server must
enforce it). The list is virtualised and has an empty state.

### 5.6 Jadwal (`/jadwal`) — staff-only nav for now
Church-wide event schedule (Ibadah, Care Group, Coaching, Training, Acara
Khusus), filterable by category, grouped by date.

### 5.7 Profil (`/profil`)
Profil menampilkan data; **perubahan dilakukan lewat ikon pengaturan →
`/pengaturan`** (revisi v3, **membalik sebagian Decision Log #9**): ubah profil
(nama, alamat, universitas, tanggal lahir), ubah kode sandi, dan ukuran font
(4 pilihan, berlaku di seluruh halaman, tersimpan di perangkat). Nomor WA
(identitas login) dan penempatan CG **tidak** bisa diubah sendiri — lewat
Leader → Admin (lihat Q&A di Home).

- Photo (session-only preview via local file upload — not persisted across
  reload, clearly captioned as such).
- **Eye-icon toggle** in the header reveals an "Informasi Lengkap" card:
  every field the app holds on the member (name, phone, role, Care Group,
  address, university, birth date), plus a note to contact
  admin/Ketua Komsel for changes.
- Journey stepper: New Comer → First Coaching → Second Coaching → **Member
  Care Group** (renamed from "Aktif di Care Group" — Decision Log #5) →
  Training Leader → Training Coach.
- **Shema Growth** *(Sub Menu 1, item 2)* — 5 milestones (First/Second/Third
  Coaching, CG Leader Training, CG Coach Training), each **read-only**:
  shows "Selesai {date}" if `growthDates` has a completion date for that
  milestone, else the next matching upcoming event's date ("Berikutnya
  {date}", matched via `milestoneId` on `eventsSeed`), else "Belum ada
  jadwal". No date-picker on this page — completion dates are set elsewhere
  (currently only seed data; no admin UI writes `growthDates` yet, see §9).
- **Training Gerejawi Lainnya** *(Sub Menu 1, item 3)* — plain, read-only
  list of other church trainings attended. No add/remove UI on this page.
- **Presensi Pelayanan summary** *(Sub Menu 1, item 4)* — count + link to
  `/presensi` (the actual "diisi sendiri oleh member" feature lives there;
  Profil just surfaces a summary rather than duplicating it).
- Link to `/tentang`, logout, footer.

### 5.8 Tentang & Ajukan Pelayanan (`/tentang`)
- SDA role glossary (Greeter, Catcher, Care Group, Leader, Pengurus Care
  Group, Coach, Shepherd) — static reference, shown to everyone.
- **Ajukan Pelayanan**: shown only to `jemaat` who have reached the "Member
  Care Group" journey stage or later (the "unlock" gate — see Home's
  Pelayanan Terbuka/Menuju Member cards). Radio-card role picker (reuses SDA
  roles minus "Care Group" itself) + Alasan & Motivasi + Kesibukan Saat Ini
  fields → submits to an inbox reviewed by Ketua Komsel / Super Admin.
  Below-threshold members see a locked notice instead.
- The **Roadmap Program 2026–2028** section that originally lived on this
  page was **removed** per explicit request (Decision Log #7) — this page's
  job is now application, not roadmap communication.

### 5.9 Panel Ketua Komsel (`/admin`, peran `admin`)

Ini panel untuk **Leader/Ketua Komsel** — pemimpin satu Care Group, mengurus
CG-nya sendiri saja (bukan CG orang lain). Per slide sumber "B.1 Pilih masuk
sebagai Leader":

- **Peserta Komsel** ✅ — melihat semua anggota CG-nya, menambah anggota baru
  (nama, no. HP, alamat, universitas, **tanggal lahir**), dan membuka detail
  kontak tiap anggota termasuk tanggal lahirnya. 🚧 *Belum bisa*: menghapus
  anggota dari CG, atau mengedit data anggota yang sudah tersimpan — saat
  ini data anggota hanya bisa ditambahkan, belum bisa diubah atau dihapus
  lagi.
- **Kehadiran** ✅ — mencatat siapa hadir di tiap pertemuan CG dengan
  menyentuh nama anggota, dengan **keterangan opsional untuk yang tidak
  hadir** (misal "Sakit", "Izin"), dan **filter per anggota** untuk melihat
  riwayat kehadiran satu orang saja lintas semua pertemuan. Daftar pertemuan
  menampilkan 2 yang terbaru dulu, dengan tombol "Tampilkan lebih banyak"
  untuk melihat riwayat lebih lama. Nama Leader ditandai dengan badge
  "Leader" di setiap daftar kehadiran. **Batas edit 14 hari** — kehadiran
  pertemuan yang sudah lewat 14 hari otomatis terkunci (badge "Terkunci"),
  tidak bisa diubah lagi oleh siapa pun, Leader maupun Super Admin. Home
  Leader juga menampilkan kartu pengingat kalau ada pertemuan yang belum
  lengkap diisi dan masih dalam masa 14 hari itu.
- **Menaikkan status/peran anggota** ✅ — Leader bisa menaikkan status
  seorang anggota **satu tahap setiap kali**, berurutan: Anggota → Pengurus
  CG → Calon Leader → Kandidat Leader (tidak bisa lompat tahap). Naik ke
  **Kandidat Leader memberi akses Panel Admin sungguhan** untuk CG yang
  sama — bukan sekadar label: kalau anggota itu belum punya akun login,
  akun baru langsung dibuatkan (perlu No. HP anggota sudah terisi), lengkap
  dengan kata sandi yang ditampilkan sekali ke Leader untuk disampaikan;
  kalau sudah punya akun, akunnya langsung naik jadi Ketua Komsel. Artinya
  satu CG sekarang bisa punya lebih dari satu akun Ketua Komsel aktif
  sekaligus (co-leader) — lihat Decision Log #15. Naik ke **Leader**
  (menjadi Leader utama/tercatat CG) tetap wewenang Super Admin saja lewat
  Komsel tab (§5.10), tidak berubah.
- **Kegiatan CG** 🟡 *(sebagian)* — Leader sudah bisa membuat **dan
  mengedit** jadwal pertemuan rutin (tab **Jadwal Komsel**, dengan kolom
  Deskripsi Acara opsional) dan acara khusus di luar jadwal rutin (tab
  **Jadwal Khusus**). **Mengedit hanya berlaku untuk pertemuan yang belum
  terjadi** — pertemuan yang tanggalnya sudah lewat ditandai "Sudah berlalu"
  dan tidak punya tombol Edit lagi, supaya riwayat yang sudah terjadi tidak
  diubah-ubah. 🚧 *Belum bisa*: mengunggah foto kegiatan CG yang muncul di
  halaman Home anggotanya sebagai "Kegiatan CG Terbaru" — foto itu untuk
  saat ini cuma data contoh bawaan aplikasi, belum ada tempat bagi Leader
  untuk menambahkannya sendiri.
- **Mengedit info CG-nya sendiri (Deskripsi CG)** ✅ — tab **Profil CG**:
  Leader menulis deskripsi singkat tentang CG-nya, tampil di halaman Program
  CG (`/komsel`) untuk semua yang melihat profil CG itu. **Catatan koreksi**:
  fitur ini semula dibangun sebagai kotak masuk "kirim info baru" bertumpuk
  (tiap kirim jadi entri terpisah, tampil sebagai kartu pengumuman khusus
  CG di Home) — user mengoreksi bahwa konsepnya seharusnya seperti mengedit
  satu kolom deskripsi profil CG, bukan feed pengumuman. Dibangun ulang
  sesuai itu; lihat Decision Log #16. Ini juga menyelesaikan item "mengedit
  moto/jadwal/lokasi CG" yang sebelumnya 🚧, sebatas kolom deskripsi —
  mengedit moto/jadwal/lokasi CG yang sudah ada dari awal (bukan deskripsi
  tambahan ini) masih belum bisa, lihat §9.
- **Pengajuan Pelayanan** ✅ — kotak masuk pengajuan pelayanan dari anggota
  CG-nya, dengan tombol tandai "sudah ditinjau" dan badge jumlah yang
  belum ditinjau.
- **Presensi Pelayanan** ✅ — melihat (tanpa bisa mengubah) riwayat presensi
  pelayanan yang diisi sendiri oleh anggota CG-nya.
- **Pelayanan bersama CG** 🚧 *(diminta, maksudnya belum jelas)* — perlu
  penjelasan lebih lanjut dari yang meminta: apakah maksudnya menjadwalkan
  CG melayani bersama di suatu acara, mencatat riwayatnya, atau hal lain?
- **Statistik & analisa CG** ✅ — tab baru **Statistik**: rata-rata
  persentase kehadiran pertemuan CG, plus **"Statistik Kesehatan CG"** per
  tangga pertumbuhan, dihitung untuk **seluruh anggota CG sekaligus**
  (bukan cuma perorangan seperti di "Pertumbuhanku", §5.2) — ditampilkan
  sebagai "X dari Y anggota sudah mencapai minimal satu tingkat" plus
  rincian jumlah anggota per tingkat: "Bertumbuh" (kehadiran CG) dan
  "Beranting" (mengajak orang baru) dihitung jujur untuk semua anggota,
  termasuk yang belum punya akun login, karena kedua data itu sudah
  tersimpan per-anggota di data CG sendiri. "Berakar" (baca Alkitab
  harian) **hanya dihitung untuk anggota yang sudah punya akun login**
  (dengan catatan jumlah cakupannya ditampilkan apa adanya) — data baca
  Alkitab memang bersifat pribadi lewat akun masing-masing, jadi anggota
  tanpa akun login belum punya riwayat untuk dihitung sama sekali, bukan
  dianggap nol.

- **Jobdesk Pengurus CG** ✅ *(revisi v3)* — tab **Profil CG**: Leader menulis
  jobdesk Pengurus CG (satu butir per baris); tampil untuk semua anggota di
  Program CG → Jobdesk Peran.
- **Permintaan pindah CG ke Admin** ✅ *(revisi v3)* — tab **Peserta Komsel**:
  anggota menyampaikan keinginan pindah ke Leader, Leader memilih anggota + CG
  tujuan + alasan lalu **Teruskan ke Admin**; statusnya (Menunggu Admin /
  dipindahkan / ditolak) terlihat di daftar dan di notifikasi.

### 5.10 Panel Super Admin (`/admin`, peran `super_admin`)

Super Admin adalah peran dengan wewenang tertinggi — bisa mengurus semua
Care Group, bukan cuma satu. Per slide sumber "D. Pilih masuk sebagai Admin
Utama":

- **Renungan** ✅ — menulis bahan renungan **mingguan** untuk bahan diskusi
  Care Group. *(Ini berbeda dari renungan **harian** pribadi di menu "Baca
  Alkitab" — lihat catatan 🟡 di bawah.)*
- **Komsel** ✅ — membuat Care Group baru beserta detailnya (nama, kategori,
  jadwal, lokasi), dan menunjuk siapa yang menjadi Leader tiap CG.
  🟡 *Daftar Leader CG* — nama Leader tiap CG sudah tampil di tab ini, tapi
  belum ada halaman "Daftar Leader" terpisah yang mengumpulkan semua Leader
  dalam satu daftar.
- **Peserta** ✅ — melihat semua anggota, dikelompokkan per Care Group;
  menambahkan anggota baru ke CG manapun; memindahkan anggota antar CG.
  🚧 *Belum bisa*: mengedit data anggota yang sudah tersimpan (nama, no. HP,
  alamat, dll) — saat ini data itu hanya bisa dilihat, ditambah, atau
  dipindah ke CG lain, belum bisa diubah isinya.
- **Data User** ✅ — melihat semua akun login yang ada; membuat akun baru
  langsung dengan kata sandi yang dibuat otomatis; menyetujui atau menolak
  pendaftar baru yang menunggu persetujuan (menyetujui = akun dibuat, kata
  sandi dibuat otomatis, orangnya langsung ditempatkan ke satu Care Group —
  lihat §3).
- **Pengajuan Pelayanan** ✅ — kotak masuk semua pengajuan pelayanan dari
  seluruh Care Group, dengan badge jumlah yang belum ditinjau.
- **Event** & **Jadwal Coaching** ✅ — membuat dan menginformasikan jadwal
  ibadah, training, dan acara lainnya untuk seluruh jemaat.
- **Data calon peserta Second Coaching** 🚧 *(diminta, belum dibangun)* —
  rencananya Super Admin bisa mencatat siapa saja yang menjadi calon
  peserta Second Coaching.
- **Kirim piagam kelulusan First/Second Coaching** 🚧 *(diminta, belum
  dibangun)* — kemungkinan besar di luar cakupan mockup lo-fi ini karena
  perlu pembuatan file sertifikat sungguhan; perlu didiskusikan apakah
  cukup diwakili sebagai catatan status "lulus" di data anggota, atau
  memang perlu fitur kirim file sertifikat.
- **Kirim renungan harian & warta** 🟡 *(sebagian)* — Super Admin sudah bisa
  menulis bahan renungan **mingguan** untuk Care Group (tab Renungan di
  atas), tapi belum ada tempat untuk menulis renungan **harian** pribadi
  ("Baca Alkitab", §5.3) maupun mengelola isi "Warta Jemaat" (§5.1) — dua
  hal itu untuk saat ini masih data contoh bawaan aplikasi (renungan
  harian) atau berlabel "Segera hadir" tanpa isi (Warta Jemaat), dan belum
  ada halaman admin untuk mengelola keduanya.

- **Rekap Pelayanan** ✅ *(revisi v3)* — tab baru: untuk tiap bidang pelayanan
  (mis. Usher) ditampilkan **jumlah anggota** (orang berbeda yang pernah
  mencatat presensi) dan namanya, bisa difilter per bidang; ringkasannya juga
  ada di Home Super Admin. Dihitung dari data Presensi Pelayanan.
- **Permintaan pindah dari Leader** ✅ *(revisi v3)* — di tab **Peserta**:
  **Pindahkan** (memindahkan anggota dan ikut memindahkan akun loginnya) atau
  **Tolak**. Memindahkan anggota dengan dropdown lama juga sekarang ikut
  memindahkan akun login anggota itu (sebelumnya akunnya tetap menunjuk CG lama).

### 5.11 Panel Coach (`/admin`, peran `coach`)

Coach adalah peran baru — "head of Leader", membina beberapa Care Group
sekaligus tapi bukan anggota dari CG manapun yang dibinanya. Per slide sumber
"C. Pilih masuk sebagai Coach":

- **Daftar CG &amp; Leader yang dibina** ✅ — tab **CG Binaan** menampilkan
  setiap Care Group yang ditugaskan ke Coach ini (satu Coach per CG,
  ditentukan Super Admin lewat tab Komsel §5.10 — lihat Decision Log #16),
  dengan nama Leader dan jumlah anggota masing-masing.
- **Melihat detail semua CG &amp; semua data anggota, leader, kandidat, calon
  leader, pengurus di bawahnya** ✅ — tiap CG di tab **CG Binaan** bisa
  dibuka untuk melihat daftar lengkap anggotanya beserta badge peran
  (Anggota/Pengurus CG/Calon Leader/Kandidat Leader/Leader), read-only.
- **Jadwal pembinaan/pertemuan dengan Leader, Kandidat, Calon Leader,
  Pengurus** ✅ — tab **Jadwal Pembinaan**: Coach membuat jadwal (judul,
  tanggal, jam, lokasi, untuk-siapa, catatan), masuk ke jadwal gereja
  sebagai kategori "Coaching" yang sama dipakai First/Second Coaching
  (belum ada kategori terpisah — lihat §9) — jadi juga muncul di halaman
  Jadwal (`/jadwal`) semua orang, bukan hanya Coach.
- **Berbagai analisa statistik semua CG yang dibina untuk dasar kebijakan**
  ✅ — tab **Statistik**: ringkasan kehadiran per CG, plus rangkuman
  "Statistik Kesehatan CG" (Bertumbuh/Beranting/Berakar) **digabung dari
  seluruh CG yang dibina sekaligus**, bukan per-CG terpisah — perhitungan
  dan batasan cakupannya sama seperti versi per-CG milik Ketua Komsel
  (§5.9): Bertumbuh &amp; Beranting jujur untuk semua anggota, Berakar hanya
  untuk anggota yang punya akun login.

### 5.12 Revisi v3 — susunan sub menu (✅ sudah dibangun di `src/`, tampilan lo-fi)

Sumber: PPTX "Revisi penempatan susunan sub menu di beranda Aplikasi" (5 slide).
Mockup hi-fi-nya ada di `full_design_v3/` (referensi saja, tidak terhubung ke
app; sejak 2026-10-20 isinya disamakan dengan `src/` — Decision Log #20).
Versi yang berjalan di `src/` tetap bergaya lo-fi — hanya susunan, fitur,
dan istilahnya yang berubah. Bentrokan dengan keputusan lama dan asumsi yang
dipakai: Decision Log #19.

- **Temu Firman (Word Encounter)** ✅ — Saat Teduh digabung dengan Baca Alkitab
  dan diganti nama (§5.3); kartunya di Home ada *sebelum* info Care Group (§5.1).
- **Faithful Journey** ✅ — menggantikan "tangga penghargaan", tiap perjalanan
  bergambar (`public/journey/*.svg`): 🌱 Rooted/Berakar (baca Alkitab), 🌿
  Branching/Beranting (membawa orang lain), 🌳 Growing/Bertumbuh (kehadiran
  Care Group), 🍎 Fruitful/Berbuah (menjadi Leader — tahap `roleProgressionStages`).
  Tampil di Home, Temu Firman, dan Care Group → Pertumbuhanku; mengetuk kartu
  membuka penjelasan + tangganya. Ambang tingkat lama dipertahankan.
- **Header Home** ✅ — sapaan kiri atas; kanan atas lonceng notifikasi, streak
  kehadiran komsel berlogo akar, dan ikon keluar (§5.1).
- **Logo/ikon → penjelasan lengkap** ✅ — grid ikon di Home dan Care Group; detail
  muncul setelah diketuk.
- **Profil → pengaturan** ✅ — ubah profil, kode sandi, ukuran font (§5.7).
- **Jobdesk Peran + Pengurus CG yang diedit Leader** ✅ (§5.2, §5.9).
- **Pindah member CG: member → Leader → Admin** ✅ (§5.9, §5.10); **Q&A** di
  bawah Contact Us ✅ (mengubah data, pindah member CG).
- **Presensi — daftar pelayanan baru** ✅ (§5.4).
- **Rekap pelayanan di Admin Utama** ✅ (§5.10).

## 6. Data Model Summary

All mock/seed data lives in `src/data/mockData.js`; all mutable app state
(care groups, prayers, applications, check-ins, likes, growth dates, etc.)
lives in `AppContext` (`src/context/AppContext.jsx`) and is persisted to
`localStorage` under `cg_*` keys. `TODAY` is a **fixed fictional date**
(`2026-08-13`, `src/utils/date.js`) — the app does not use the real device
clock for in-app "today" logic, so seeded relative dates (streaks, tiers,
"upcoming" windows) stay consistent regardless of when it's actually opened.

Tambahan revisi v3 (state di `AppContext`, disimpan di `localStorage`):
`userOverrides` (`cg_user_overrides` — nama/kode sandi/CG akun yang diubah dari
app, ditumpuk di atas akun bawaan sehingga akun demo pun bisa berubah),
`transferRequests` (`cg_transfer_requests` — status `menunggu` →
`dipindahkan`/`ditolak`), `fontScale` (`cg_font_scale`, mengatur ukuran font
akar dokumen), `careGroup.pengurusJobdesk` (daftar butir; bawaan
`defaultPengurusJobdesk`), `presensiPelayananGroups` (daftar bidang Presensi),
`faithfulJourneys` (definisi 4 perjalanan), dan `renungan.verseText` (teks
ayat). `utils/pelayanan.js` menghitung rekap pelayanan.

Key entities: `careGroupsSeed` (groups + nested members + meetings +
`description` — the CG's own profile description, §5.9 — + `coachId`/
`coachName`, the one Coach assigned to this CG, §5.11), `demoUsers`
(+ `registeredUsers` for self-registered accounts **and** accounts created
by promoting a member to Kandidat Leader — see `promoteMember()`),
`serviceApplicationSeed`, `pelayananCheckinSeed`, `renunganHarianSeed`,
`bibleReadingCheckinSeed`, `growthDatesSeed`, `otherTrainingSeed`,
`invitationSeed`. Tier ladders: `readingTiers`, `cgGrowthTiers`,
`invitationTiers` — all consumed by the shared `computeTierStats()` engine.
`nextPromotionRole()` (`mockData.js`) defines the one-stage-at-a-time member
promotion ladder (§5.9). Each meeting object also carries an optional
`description` field (free text, shown alongside the topic, editable via
`updateMeeting()` until the meeting date has passed) and an
`attendanceNotes` map (`memberId` → optional free-text reason for an
absence, written via `setAttendanceNote()`, kept separate from the
`attendance` boolean map so toggling presence never erases a recorded
reason). `ATTENDANCE_EDIT_WINDOW_DAYS` / `isAttendanceLocked()` /
`attendanceEditDeadline()` (`utils/date.js`) implement the 14-day attendance
edit lock (§5.9). `myCoachedGroups` (derived in `AppContext`, `careGroups`
filtered by `coachId === user.id`) and `setCareGroupCoach()` back the Coach
role (§5.11).

## 7. Decision Log

Chronological record of resolved ambiguities/conflicts. Each entry: what was
asked, what was decided, why.

1. **Pre-app onboarding procedure (web page + WA admin qualification flow)
   is out of scope.** The source deck describes a whole procedure before a
   user ever opens the app; the user explicitly said "web bukan urusan kita,
   jadi kita bisa skip dulu." The app assumes credentials already exist.
2. ~~Kehadiran (attendance) views show only the last 7 days, not full
   history, per explicit request.~~ **Superseded by Decision #11** — the
   7-day cutoff was replaced by pagination once it made "load more"
   meaningless (almost never more than 2 meetings in a 7-day window).
3. **Registration form is minimal (Nama + Nomor WA + password) despite a
   much richer spec existing** (Data Pribadi + Data Gerejawi with ~15
   fields). User explicitly said "saat ini hanya nomor WA yang diutamakan
   saja" — the richer form is a known future superset, not a contradiction.
4. **Login identifier changed from arbitrary username to phone number**,
   password unchanged. Applies to both demo accounts and self-registered
   accounts.
5. **Journey stage "Aktif di Care Group" renamed to "Member Care Group"**,
   and reframed as something earned via an attendance threshold
   (`MEMBERSHIP_ATTENDANCE_THRESHOLD = 4`), not just "currently attending."
   This directly gates the Ajukan Pelayanan feature (§5.8).
6. **Doa and Jadwal hidden from the member nav "for now."** Explicitly
   framed as temporary by the user; final disposition (delete entirely vs.
   fold into another page vs. keep as a secondary/overflow tab) is an open
   item (§9) — **do not delete the underlying pages/routes** until that's
   resolved, since staff roles still use them.
7. **Roadmap Program 2026–2028 removed from `/tentang`**, replaced by the
   Ajukan Pelayanan flow — the user judged the roadmap didn't belong on a
   page whose job is now "apply for a ministry role."
8. **Program Baca Alkitab and the three Profil "Shema Growth" sub-menus were
   built directly from exact-threshold slide specs** (no clarification
   needed) — see §5.3, §5.7. Where the source material didn't specify a
   value (e.g., Beranting tier colors, "Berakar Kokoh"/"Bertumbuh Kokoh"'s
   exact "di atas itu semua" ceiling), the app fills the gap with the
   smallest defensible value one step above the last specified tier, and
   this PRD flags each such fill explicitly rather than silently guessing.
9. **Profil is read-only for the member; edits go through admin.** *(Sebagian dibalik oleh Decision #19: kini ada ikon pengaturan untuk ubah profil/kode sandi/ukuran font; Nomor WA dan penempatan CG tetap lewat admin.)* The
   initial build let members self-edit Shema Growth dates (date-picker
   inputs) and self-manage the "Training Gerejawi Lainnya" list (add/remove
   form). The user corrected this: both should be pure information display
   — growth milestones show a completion date if set, otherwise the next
   scheduled occurrence pulled from `eventsSeed` via `milestoneId`, and the
   training list has no edit affordance at all. A new eye-icon toggle on
   Profil surfaces *all* fields the app holds on the member (including ones
   not otherwise shown, like address/university/birth date) with an explicit
   "contact admin to change" note — establishing "view your data, contact
   admin to change it" as the pattern for member-owned data going forward.
   `setGrowthDate`/`addOtherTraining`/`removeOtherTraining` remain in
   `AppContext` (harmless, unused by any UI) for a future admin-side editor.
10. **"Care Group" as app-identity branding renamed to "SHEMA."** Scoped
    strictly to the app's own name/kicker label (sidebar, mobile top bar,
    Login, Register, Profil footer, page title). Every legitimate use of
    "Care Group" as the small-group feature's actual name — Program CG,
    "Care Group Kasih Setia", member/CG counts, etc. — is untouched; those
    two meanings of the phrase now read as clearly distinct in the UI.
11. **Kehadiran's "last 7 days" filter (Decision #2) removed in favor of
    pagination.** The user asked for the attendance list to lazy-load (show
    the 2 most recent, "Tampilkan lebih banyak" to reveal older ones). With
    the 7-day cutoff still in place that button would almost never have
    anything to reveal — cg1 only ever has ≤2 meetings inside a 7-day
    window. Resolved by dropping the date filter entirely and letting
    pagination alone control how much history is visible at once, in both
    `Komsel.jsx` and the Ketua Komsel panel. Flagged here rather than
    silently reversing #2, per this document's own conflict-check rule.
12. **Reversed: a `jemaat` account can no longer exist without a Care
    Group.** The original design (§3/§8) deliberately let self-registration
    create an unplaced account, with several pages built to degrade
    gracefully for that state. The user explicitly revisited this — "kalau
    kemarin kita bahas bahwa menjadi member belum tentu bergabung CG, itu
    sudah tidak berlaku lagi, karena sekarang yang masuk sudah pasti sudah
    bergabung CG" — and this is the direct cause of Decision #13's
    approval-based registration redesign: since every account now gets a CG
    at the moment of creation (`createUser()` enforces this), the "no CG
    yet" `jemaat` state is no longer reachable through normal use. The old
    defensive UI stays as a fallback (§8) but is not a designed path anymore.
13. **Self-registration became approval-based; Super Admin gained direct
    user/roster management.** Requested together as one feature: (a) demo
    `jemaat` accounts trimmed from 3 to 1, since they existed to demo a
    membership nuance that Decision #12 retired; (b) `/register` now queues
    a `pendingRegistrations` entry instead of creating an active account —
    no password collected at that point; (c) Super Admin's Peserta tab
    regrouped by CG name and gained a "insert new roster entry into any CG"
    form; (d) a new Data User tab lets Super Admin see every login account,
    create one directly with an auto-generated password, and
    approve/reject pending self-registrations (approval = generate password
    + create account + place in the chosen CG, one action). See §3, §5.10.
14. **PRD-only update: full Leader and Super Admin feature lists documented,
    no code changed.** The user shared two source slides ("B.1 Pilih masuk
    sebagai Leader" and "D. Pilih masuk sebagai Admin Utama") and explicitly
    asked only for this document to be updated — not implemented — and to be
    written so a non-technical reader can follow it. This is what produced
    the ✅/🟡/🚧 status-tag system (see "Cara Membaca Dokumen Ini" at the top)
    and the expanded §5.9/§5.10. Everything tagged 🚧 or 🟡 in those two
    sections is a **documented request, not a shipped feature** — do not
    assume it exists in the app just because it's now written down here.
15. **Seven §5.9 Leader items built in one batch — two of them needed a
    clarifying question first, both asked and answered before writing code**
    (see changes.md 2026-09-08 for the full list). The two questions:
    (a) *does "Kandidat Leader" having "privileges yang sama dengan leader"
    mean a visible label only, or real Panel Admin access?* — answered: **real
    access**. This is a genuine architecture change from "one Care Group, one
    admin account" to "one Care Group, possibly several admin accounts (a
    co-leader)" — `promoteMember()` creates or upgrades a login account when
    a member reaches this stage. (b) *can a Leader set a member to any of the
    three statuses directly, or must it go stage-by-stage?* — answered:
    **stage-by-stage**, enforced in code (`nextPromotionRole()` only ever
    offers the single next stage). Both answers came from the user, not
    assumed, given how much the "real access" answer in particular changes
    the app's account model. Also fixed in passing: `shiftDate()` had a
    latent UTC-conversion bug that silently shifted displayed dates back one
    day in this app's own Asia/Jakarta timezone — invisible everywhere it was
    previously used (internal same-convention comparisons only) until the new
    14-day attendance-lock deadline became the first place its result was
    shown directly to a user.
16. **Five corrections/additions to the Decision #15 batch, plus a brand-new
    Coach role, requested together.** (a) **"Info CG" was the wrong shape** —
    built as a feed of posts (Decision #15), the user corrected it should be
    "like editing a CG profile description" instead: a single overwritable
    text field, not a running list. Rebuilt as the **Profil CG** tab
    (`setCgDescription()`, one `description` string per CG) shown on the CG's
    own profile page (`/komsel`), not as a Home news card — the whole
    "separate Home card for CG-only info" idea from #15 is retired along with
    the feed shape, since a static profile field isn't news. (b) **Jadwal
    Komsel gained edit**, restricted to meetings that haven't happened yet
    (`updateMeeting()`, gated on `isPastMeeting()` in the UI) — editing a
    meeting that already occurred was explicitly excluded. (c) **Birthdate
    added to the "Tambah Peserta" form and the Peserta detail view** — the
    field (`birthDate`) already existed on seeded members and powered the
    Anggota tab's "Ulang Tahun Terdekat" card, but Leader had no way to see
    or set it for a member added through the panel; both gaps closed
    together. (d) **Attendance gained an optional per-person absence note**
    (`attendanceNotes`, `setAttendanceNote()`) — kept as a field separate
    from the `attendance` boolean so flipping presence never wipes a
    previously-recorded reason. (e) **Kehadiran gained a per-member filter**
    — a dropdown narrows every visible meeting card down to one person's row,
    for scanning one member's history without the rest of the roster in the
    way. (f) **New `coach` role**, introduced from a third source slide ("C.
    Pilih masuk sebagai Coach"): oversees several Care Groups at once (a
    "head of Leader"), own panel (§5.11: CG Binaan / Jadwal Pembinaan /
    Statistik). Judgment calls made without asking, since each mirrors an
    existing pattern rather than inventing a new one: **one Coach per CG**
    (`coachId`, single-valued — mirrors `leaderId`'s one-Leader-per-CG
    shape), **assigned by Super Admin via a dropdown** in the Komsel tab
    (mirrors the existing Leader-reassignment dropdown, §5.10), **Coach
    accounts created via Super Admin's existing "Buat User Baru" form** (a
    new "Coach" option alongside Anggota/Ketua Komsel/Super Admin — no new
    creation flow needed), and **Jadwal Pembinaan reuses the existing
    "Coaching" event category** rather than inventing a separate one (see
    §9 for the resulting mixing-with-First/Second-Coaching caveat this
    causes on the shared `/jadwal` page).
17. **Real Shema logo artwork supplied and swapped in for the placeholder.**
    The sidebar/top-bar/Login/Register "Shema" branding (Decision #10) had
    been a plain colored circle + Lucide icon + separate text since no real
    asset existed yet. The user provided the actual logo (`public/logo-shema.png`)
    — used as-is everywhere that placeholder appeared, including the
    favicon, with the redundant "Shema"/"GKI Gejayan" text dropped next to
    it since the artwork already includes that wordmark.
18. **Hi-fi design exploration added as a separate, parallel deliverable —
    the shipped app's lo-fi direction (§1) is unchanged.** The user asked
    for a high-fidelity redesign of every screen built so far, explicitly
    scoped to a new folder (`full_design/`) rather than "make the app itself
    hi-fi." This resolves what would otherwise be a direct conflict with
    §1's "Design direction: intentionally lo-fi/wireframe" — that line still
    accurately describes `src/`, which was not touched. `full_design/`
    is a static HTML/CSS/JS mockup set (see changes.md 2026-09-09), useful
    as a visual reference for a possible future "make it real" pass, but it
    is **not wired to the React app's state, routes, or data** — it's a
    design artifact, not a build target. If a future request asks to bring
    this visual language into the actual app, that's a new, larger decision
    (likely a full Tailwind theme + component pass) and should be raised
    explicitly rather than assumed. **Revised same day (v2)**: the user
    reviewed the first pass and judged it still read as recolored lo-fi —
    same flat card/list structure, no real imagery, no motion beyond a
    hover color change. Asked for a full redo across layout depth, real
    imagery, and motion together, with visual direction left to my
    judgment. Rebuilt around hero cover photos, asymmetric bento grids,
    real (seeded placeholder) photography throughout, and actual motion —
    scroll reveal, parallax, cursor-tracking spotlight borders, count-up
    numerals, button ripple (see changes.md 2026-09-09 (2)). Same
    non-conflict logic as above still holds: still `full_design/` only,
    still not wired to `src/`.
19. **Revisi susunan sub menu (PPTX "Revisi penempatan susunan sub menu di
    beranda Aplikasi") — mula-mula didesain di `full_design_v3/`, lalu
    dibangun di `src/` secara lo-fi atas permintaan "update dulu lo-fi-nya,
    belum mau full design".** `full_design/` (v1/v2) tidak diubah. Tercatat di
    §5.12. Asumsi di bawah dipakai apa adanya karena tidak ada koreksi dari
    pemilik produk — **masih bisa diubah**. Beberapa butir **bertabrakan
    dengan keputusan lama**, ditandai di sini supaya tidak diam-diam menimpa:
    (a) *Ikon pengaturan di Profil untuk mengubah profil/kode sandi/ukuran
    font* **membalik sebagian Decision #9** ("Profil read-only; edit lewat
    admin") — di desain v3, nama/foto/alamat/universitas/tanggal lahir bisa
    diubah sendiri, tetapi Nomor WA (identitas login) dan penempatan CG tetap
    lewat Leader → Admin, sejalan dengan Q&A di slide 2. (b) *Daftar
    pelayanan di Presensi* (Ibadah KBU … Komisi Dewasa) memakai taksonomi
    **bidang pelayanan gereja**, berbeda dari `pelayananRoles` yang sekarang
    (peran SDA: Greeter, Catcher, dst.); "Ajukan Pelayanan" tidak disebut di
    slide sehingga dianggap tidak berubah — dua daftar itu kini berbeda dan
    perlu keputusan. (c) *Saat Teduh + Baca Alkitab → Temu Firman* mengganti
    nama menu & kartu Home (§5.1, §5.3) dan menghapus kartu "Saat Teduh" yang
    terpisah. (d) *"Tangga penghargaan" → Faithful Journey* menambah satu
    perjalanan baru, **Berbuah (menjadi leader)**, dan mendefinisikan ulang
    **Bertumbuh = kehadiran CG + baca firman** (sebelumnya hanya kehadiran CG;
    baca firman = Berakar). Ambang tingkat lama (mis. Mulai Berakar 25×/bulan)
    dianggap tetap sampai ada keputusan. (e) *Streak diganti logo akar* —
    "akar" di Faithful Journey berarti baca Alkitab, padahal streak yang
    dimaksud adalah kehadiran komsel; desain mempertahankan angka streak
    kehadiran dengan ikon akar, **perlu dikonfirmasi**. (f) *Pindah member
    CG lewat Leader → Admin* berbeda dari alur sekarang di mana hanya Super
    Admin yang bisa memindahkan (§5.10); desain menambah langkah "permintaan
    dari Leader" sebelum Admin memindahkan. (g) Slide 5 menulis "Ibadah
    Imersif" dua kali — dianggap salah ketik.

20. **Hi-fi v3.1 — `full_design_v3/` dibuat ulang agar identik dengan lo-fi
    yang sudah disetujui, dan memakai warna logo.** Permintaan: "prototype
    user sudah oke, buatkan yang high fidelity; kalau sudah ada, update sesuai
    lo-fi; warna pakai warna logo, balance tapi tetap rapi dan clean".
    Tidak ada bentrokan dengan keputusan sebelumnya; hal-hal berikut perlu
    diketahui supaya tidak mengejutkan: (a) **Aturan visual hi-fi
    sekarang**: 60% netral putih-kebiruan, 30% navy, 10% warna logo — tiap
    warna punya satu fungsi tetap (biru aksi/CG, hijau Firman/sukses, oranye
    streak/Presensi, merah Pelayanan, ungu kepemimpinan, teal informasi).
    Ini menggantikan palet terracotta di mock v3 lama dan palet "warm neutral
    + one terracotta accent" yang tertulis di §1 **hanya untuk lo-fi**;
    **aplikasi di `src/` belum memakai warna logo** — kalau mau, itu langkah
    terpisah (belum diminta). (b) Mock hi-fi memperlihatkan halaman bersama
    dari satu sudut pandang (Calvin; Jadwal dari Leader; Doa dari Super
    Admin) agar tidak menggandakan 20+ file — bukan perubahan perilaku.
    (c) Foto kegiatan/poster/ilustrasi renungan memakai gambar placeholder;
    aset asli menunggu dari gereja. (d) Mock ini statis; angka dihasilkan oleh
    `tools/hifi-v3/build.sh` dari `src/`, jadi **bila lo-fi berubah, mock
    perlu dibangun ulang** (satu perintah).

21. **Hi-fi v3.2 — tampilan mengikuti aplikasi mobile native (target React
    Native).** Permintaan: "akan dibuild di mobile (React Native), tampilan
    harus layaknya aplikasi mobile". **Bentrok dengan lo-fi/§1:** lo-fi `src/`
    adalah web responsif dengan sidebar dan bottom nav berisi semua menu
    (hingga 8 untuk Super Admin/Coach). Hi-fi kini memakai **tab bar maksimal
    5** (Anggota: Home, Care Group, Firman, Presensi, Profil; peran lain:
    Home, Care Group, Firman, Admin, Profil); Jadwal, Doa, dan Presensi untuk
    non-anggota dipindah ke ikon Home sebagai layar bertumpuk dengan tombol
    kembali. Isi tiap layar tidak berubah. Ini **asumsi untuk build React
    Native** — lo-fi `src/` tidak diubah; perlu konfirmasi apakah susunan tab
    ini dipakai di aplikasi final.

21. **Hi-fi React dibangun sebagai app terpisah (`hifi/`), tata letak = lo-fi.**
    Permintaan: hi-fi dengan React (bukan HTML statis), mock data tetap ada,
    tata letak sama dengan lo-fi yang sudah disetujui client, gaya lebih
    modern. Ini menyentuh Decision #18/#20 (aplikasi `src/` tetap lo-fi dan
    membawa gaya hi-fi ke app harus diputuskan eksplisit), jadi ditanyakan
    dulu; jawaban pemilik produk: **folder terpisah** (`src/` lo-fi tetap
    utuh sebagai referensi client) dan **palet logo v3.1** (60/30/10, satu
    fungsi per warna — Decision #20a). `hifi/` adalah salinan `src/` dengan
    Vite sendiri; halaman, rute, context, dan `mockData.js` identik, hanya
    tampilan yang berubah, lewat pemetaan ulang token Tailwind + komponen dasar.
    **Konsekuensi**: perubahan fitur kini harus diterapkan ke **dua** app
    (`src/` dan `hifi/`) — belum ada mekanisme berbagi kode; kalau ini jadi
    beban, langkah berikutnya memindahkan data/context ke paket bersama.
    Mock `full_design_v3/` (HTML statis) tetap sebagai referensi visual.

22. **URL utama = hi-fi React (`hifi/`), lo-fi di `/lofi/`** (2026-10-21).
    Membalik anggapan lama bahwa yang di-deploy adalah lo-fi `src/`. Lo-fi tetap
    dipertahankan sebagai referensi di `caregroup.vercel.app/lofi/`. Catatan:
    Decision Log memuat dua entri bernomor #21 (hi-fi React dan hi-fi v3.2
    mobile) dari dua sesi berbeda — perlu dirapikan.

23. **Hi-fi React (`hifi/`) memakai pola aplikasi mobile.** Sama dengan arah
    mock v3.2 (tab bar 5 menu, layar bertumpuk, bingkai ponsel di desktop) —
    kini diterapkan ke aplikasi live di URL utama. **Bentrok dengan lo-fi:**
    lo-fi menaruh hingga 8 menu di navigasi; hi-fi hanya 5 tab, sisanya lewat
    ikon Home/Profil. Lo-fi `/lofi/` tidak diubah. Menunggu konfirmasi bahwa
    susunan tab ini dipakai untuk build React Native.

24. **Mobile (`mobile/`): route guards, one-time passwords, anonymous
    prayers** (2026-12-10). (a) Deep links respect the nav rules of §4:
    `/admin` and `/jadwal` redirect Anggota to Home, `/doa` redirects everyone
    except Super Admin and Coach, and the Presensi tab redirects non-members
    to `/presensi-pelayanan`. These are UX guards only; server-side RBAC is
    mandatory (`mobile/SECURITY.md`). (b) A generated temporary password is
    shown once, masked, with "Tampilkan"/"Salin", and disappears after 60 s,
    on backgrounding and on leaving the screen. (c) Prayer anonymity as in
    §5.5. No conflict with Decision Log #6/#15 — they are the source of the
    guard rules. Copy term fixed to "Kata sandi" (the web hi-fi still says
    "kode sandi" in places; not changed here).

25. **Backend API (`backend/`) dibuat — Node.js + Fastify 5 + Prisma 6 +
    MySQL 8 + TypeScript + Zod** (2026-12-21). Ini melanjutkan §10 "Real
    backend" yang sebelumnya out of scope untuk prototipe; frontend (`src/`,
    `hifi/`, `mobile/`) **belum diintegrasikan** dan masih memakai mock
    lokal. **Arsitektur:** per modul vertical slice dengan lapisan terpisah —
    `routes` (URL + auth/RBAC) → `controller` (validasi Zod + mapping HTTP) →
    `service` (usecase, transaksi, otorisasi resource) → `repository` (query
    Prisma) → MySQL; aturan murni di `src/domain/`, keamanan/error/token di
    `src/lib/` & `src/plugins/`, schema di `prisma/schema.prisma` (24 model),
    seed data demo di `prisma/seed.ts`. **Keputusan/aturan yang ditegakkan di
    server:** (a) password Argon2id; access token JWT 15 mnt + refresh token
    opaque 30 hari yang dirotasi dan disimpan hash-nya (reuse → semua sesi
    dicabut); (b) throttle login per akun 5× → 60 dtk di DB + rate limit per
    IP; (c) RBAC di route **dan** scoping resource di service (Anggota: data
    sendiri + CG-nya; Ketua Komsel: CG-nya; Coach: CG binaan; Super Admin:
    sesuai kebutuhan; directory CG terbuka untuk semua user login); (d)
    prinsip privasi mobile ikut berlaku: pokok doa anonim default tidak
    menyimpan penulis, "Doakan" idempoten per akun, kontak anggota (HP/
    alamat/kampus) tidak dikirim ke sesama Anggota; (e) **dua gap frontend
    diperbaiki di server:** stage `Member Care Group` naik otomatis setelah
    ≥ 4 kehadiran pertemuan lampau (T5), dan edit pertemuan ikut memperbarui
    event Jadwal tertaut (`meetingId` / T6); (f) pindah CG (langsung/
    permintaan) menurunkan akun `admin` tertaut menjadi `jemaat` dan
    mengosongkan slot Leader bila Leader dipindah — lebih ketat dari perilaku
    mock lama; (g) **tanggal bisnis** memakai `APP_TODAY` (default contoh
    `2026-08-13` agar cocok dengan seed) atau tanggal real `Asia/Jakarta`; (h)
    audit log mutasi terautentikasi tanpa body/PII; (i) `GET /api/v1/meta`
    menyatukan katalog referensi statis. **Sengaja belum dibuat:** endpoint
    `/sync/push` & `/sync/pull` (kontrak `mobile/src/platform/sync.ts`),
    upload foto, OTP/WA, dan integrasi frontend. Rincian: `backend/README.md`;
    riwayat: `changes.md` 2026-12-21.

26. **Backend: sync offline-first, upload multer, dan penyesuaian akses mobile**
    (2026-12-23). Melanjutkan Decision #25; frontend tetap **belum
    diintegrasikan** (mobile masih `LocalOnlySyncService`). **(a) Sync
    offline-first** — `POST /api/v1/sync/push` (entry berurutan, idempoten
    per `(userId, entry.id)` via `SyncOperation`, maks. 100 entry/request)
    dan `GET /api/v1/sync/pull?since=` yang mengembalikan `changes` berupa
    `{ type: 'snapshot', data }` scoped per peran; cursor = revisi global
    `SyncRevision` yang naik setiap mutasi authenticated sukses. Kontrak
    `mobile/src/platform/sync.ts` terpenuhi di sisi server, tetapi
    `createSyncService()` mobile belum diganti. Action yang membuat kata
    sandi sementara/pendaftaran publik (`registerUser`, `createUser`,
    `approvePendingRegistration`, `promoteMember`) wajib online
    (`SYNC_ACTION_ONLINE_ONLY`). **(b) Upload foto memakai multer** —
    `POST /api/v1/uploads` (field `file`, gambar, default maks. 5 MB,
    `UPLOAD_DIR` lokal) + `GET /api/v1/uploads/:filename` (auth); URL
    gambar dapat disimpan di `ActivityPhoto.url`, `Renungan.imageUrl`,
    `announcements.images[].url` (migrasi `20261223000000_sync_uploads`).
    **(c) Akses mobile** — `GET /events` read-only untuk semua role login
    (milestone Shema Growth), `GET /transfer-requests/me` untuk anggota,
    dan `phone` Leader tetap dikirim ke `jemaat` pada detail CG (kontak
    anggota lain tetap disembunyikan). Belum termasuk tetap: integrasi
    frontend, notifikasi push/WA, OTP, foto profil khusus, manajemen akun
    lanjutan. Rincian: `backend/README.md`; riwayat: `changes.md`
    2026-12-23.

27. **Mobile: fondasi clean architecture + auth API** (2026-12-23).
    Mode demo/mock tidak lagi dipakai; target akhir 100% data dari API.
    Library: `zod`, `@tanstack/react-query`, `axios`, `zustand`. Layer:
    `domain` (entity + kontrak repository), `application` (auth store
    Zustand + hook React Query), `infrastructure` (axios client + refresh
    single-flight, zod DTO/mapper, SecureStore session, query client),
    `presentation` (provider + layar). Auth mobile sudah 100% API
    (`/auth/login|register|logout|refresh|me|change-password`,
    `PATCH /users/me`); token & user cache di SecureStore, idle timeout
    30 mnt/umur 30 hari, revalidasi `/auth/me` saat online dengan fallback
    cache offline; error backend dinormalisasi ke `ApiError`. URL API lewat
    `EXPO_PUBLIC_API_URL`. Layar data lain masih memakai store lokal lama
    sampai fase migrasi data + `RemoteSyncService` (`/sync/push`,
    `/sync/pull`); demo login/reset dihapus dari UI/config. Verifikasi:
    typecheck, lint, 177 unit test lulus; belum diuji di perangkat.
    Rincian: `mobile/README.md`; riwayat: `changes.md` 2026-12-23 (2).

28. **Mobile: data layer clean architecture untuk Meta, Care Group, dan
    Me** (2026-12-23). Melanjutkan Decision #27. Ditambahkan entity +
    repository kontrak domain, zod DTO + mapper infrastructure, repository
    axios (`/meta`, `/care-groups`, `/directory`, `/statistics`,
    `/care-groups/:id`, `/me/journey`, `/me/growth`, `/me/invitations`),
    dan hook React Query di `application/` (`useMetaQuery`,
    `useCareGroupsQuery`, `useCareGroupDetailQuery`, dll) melalui satu
    `AppServicesProvider`. Hook hanya aktif saat auth terautentikasi.
    Response divalidasi zod dan dipetakan ke entity domain (termasuk
    `MeetingDetail.locked`, `ActivityPhotoDetail.url`,
    `OtherTraining.date: string | null`). Belum ada layar yang dipindah ke
    hook baru; migrasi layar dilakukan bertahap setelah ini. Verifikasi:
    typecheck, lint, 182 unit test lulus. Rincian: `changes.md`
    2026-12-23 (3).

29. **Mobile: slice Event, Announcement, Materi dan wiring layar
    read-only** (2026-12-23). Melanjutkan Decision #28. Repository +
    zod DTO/mapper + hook React Query untuk `GET /events`,
    `GET /announcements`, `GET /materi`; layar `JadwalScreen`,
    `AnnouncementsCard`, tab Materi di `KomselScreen`, dan event di
    `ProfilScreen` kini memakai API (bukan seed lokal). Test DTO/mapper
    ditambah; typecheck, lint, 183 unit test lulus. Rincian:
    `changes.md` 2026-12-23 (4).

30. **Mobile: slice Prayer + Renungan (Temu Firman) dan mutations**
    (2026-12-23). Melanjutkan Decision #29. Repository + zod DTO/mapper
    + hook React Query + mutation untuk prayers (`GET/POST /prayers`,
    `POST /prayers/:id/pray`) dan renungan (`GET /renungan`, detail,
    like, komentar, check-in); `DoaScreen`, `TemuFirmanScreen`,
    `RenunganDetail`, dan `TemuFirmanCard` kini memakai API (bukan
    store lokal/seed). State per-user (`likedByMe`, `read`, `prayedByMe`)
    dipakai dari server. Test DTO/mapper ditambah; typecheck, lint, 184
    unit test lulus. Rincian: `changes.md` 2026-12-23 (5).

31. **Mobile: Care Group tab + mutasi kehadiran/jobdesk/invitation**
    (2026-12-23). Melanjutkan Decision #30. `KomselScreen` dan komponen
    turunannya memakai API (`useCareGroupDetailQuery`, `useMetaQuery`,
    `useCareGroupDirectoryQuery`, `useMyInvitationsQuery`,
    `useAddInvitationMutation`, `useMyJourneyQuery`); `FaithfulJourney`
    dihitung dari `/me/journey` + `/meta`; attendance toggle dan catatan
    tidak hadir memakai `PATCH /care-groups/:id/meetings/:meetingId/attendance/:memberId`;
    mutation meeting/description/jobdesk disiapkan untuk panel Leader.
    Typecheck, lint, 184 unit test lulus. Rincian: `changes.md`
    2026-12-23 (6).

32. **Mobile: panel Leader, Presensi, Tentang/Ajukan Pelayanan, Profil
    penuh API** (2026-12-23). Melanjutkan Decision #31. Ditambahkan
    repository + hook untuk transfer, service application, pelayanan, dan
    mutasi anggota/promosi/event. Panel Leader (Peserta, Kehadiran, Profil
    CG, Statistik, Pengajuan, Presensi, Jadwal Komsel, Jadwal Khusus)
    memakai API penuh. `ProfilScreen`, `PresensiScreen`,
    `TentangScreen`+`ApplySection`, dan tab Event Super/Coach memakai API
    (tanpa `useApp`/seed untuk alur utamanya). Verifikasi: typecheck,
    lint, 185 unit test lulus. Sisa legacy: panel Super/Coach bagian
    Peserta/User/Komsel/Rekap/Materi, Home cards/notifikasi, font/outbox,
    dan `RemoteSyncService`. Rincian: `changes.md` 2026-12-23 (7).

33. **Mobile: panel Super Admin, Coach, dan Home memakai API**
    (2026-12-23). Melanjutkan Decision #32. Ditambahkan UserRepository
    dan perluasan CareGroup/Materi/Transfer repository + hook; panel
    Super Admin (Komsel, Peserta, Data User, Pending Registrations,
    Materi, Pengajuan, Rekap, Event/Coaching), panel Coach, HomeScreen +
    RoleHomes + HomeHeader + cards, serta komponen yang masih membaca
    seed (MembershipCard, ServiceJourneyCard, CoverageCards, Jadwal,
    Temu Firman kategori/journey) kini memakai API/meta. Tabs layout,
    RequireRole, AdminScreen memakai auth store. Verifikasi: typecheck,
    lint, 186 unit test lulus. Sisa: Pengaturan font/outbox lokal,
    AppProvider/seed/platform legacy, dan `RemoteSyncService`.

34. **Mobile: RemoteSyncService + snapshot cache terenkripsi**
    (2026-12-23). Melanjutkan Decision #33. `SyncService` remote
    (`/sync/push`, `/sync/pull`) + zod schema snapshot; `SyncProvider`
    memulihkan snapshot terenkripsi saat launch (offline read), push
    outbox pending, pull snapshot terbaru dengan cursor, simpan cursor +
    snapshot di SQLCipher, sinkron ulang saat online, dan bersihkan cache
    saat logout. Font scale pindah ke Zustand (`uiStore`); `AppProvider`
    legacy tidak lagi dipasang di root layout, sehingga runtime memakai
    API + React Query + SecureStore + SQLCipher. Mutation hooks masih
    online-langsung (antrean mutation offline memakai outbox adalah
    langkah berikutnya). Verifikasi: typecheck, lint, 188 unit test
    lulus. Rincian: `changes.md` 2026-12-23 (9).

35. **Mobile: antrean mutation offline (outbox) + optimistic update**
    (2026-12-23). Melanjutkan Decision #34. `useOfflineMutation` memetakan
    mutation domain ke action `/sync/push`, menyimpan ke outbox terenkripsi
    saat offline/network error, memperbarui cache React Query secara
    optimistic, dan memicu sinkron saat online. Mutation online-only
    (auth, createUser/approve/promote) tetap langsung ke REST. Hook
    mutation utama (attendance, meeting, CG, anggota, event, materi,
    invitation, prayer, renungan, transfer, pengajuan, pelayanan, reject
    pendaftar) sudah memakai jalur ini. Verifikasi: typecheck, lint, 188
    unit test lulus. Sisa: cleanup file legacy store/seed/platform yang
    masih dipakai test lama dan uji di perangkat.

36. **Mobile: cleanup legacy mock/store dan finalisasi struktur**
    (2026-12-23). Melanjutkan Decision #35. Seluruh store/reducer/seed/
    auth lokal/credentials/session/throttle/sync lokal dan test legacy
    dihapus dari runtime mobile; domain logic murni tetap ada dengan
    konstanta katalog di `domain/logic/constants.ts` dan notifikasi
    menerima announcements API. Storage SQLCipher dirampingkan; STARTUP
    pindah ke `infrastructure/config/appConfig.ts`; PrivacyShield tanpa
    DEMO_MODE. Test menjadi 6 suite/67 test (domain logic murni,
    validation, clipboard, DTO+mapper auth/data/sync). Runtime mobile
    sepenuhnya API + React Query + Zustand + SecureStore + SQLCipher.
    Sisa: uji E2E perangkat & notifikasi push/foto asli. Rincian:
    `changes.md` 2026-12-23 (11).

## 8. Pages That Must Handle "No Care Group" Gracefully

**No longer a normal onboarding path** as of Decision Log #12 — every
account is placed into a CG the moment it's created (whether via approval or
direct Super Admin creation), so `careGroupId: null` shouldn't occur for a
real `jemaat` account anymore. The fallback UI below is kept as a defensive
edge case (e.g. `super_admin`'s own account legitimately has no CG) — **do
not delete it**, but don't treat it as reachable through normal registration:

- Home → welcome card (no journey-dependent CG cards)
- Program CG → Info Umum only, no tabs
- Presensi Pelayanan → empty-state, no check-in form
- Tentang → Ajukan Pelayanan gated on journey stage, independent of CG

## 9. Open Items (Belum Dikerjakan / Menunggu Keputusan)

Daftar ini adalah rangkuman backlog. Untuk detail lengkap tiap item panel
Leader/Super Admin, lihat tanda 🚧 dan 🟡 di §5.9 dan §5.10 — daftar di sini
hanya ringkasan + hal-hal di luar kedua panel itu.

**Menunggu Leader/Ketua Komsel (§5.9):** mengedit/menghapus data anggota,
mengunggah foto "Kegiatan CG Terbaru", mengedit moto/jadwal rutin/lokasi CG
yang sudah ada sejak awal (beda dari kolom Deskripsi CG yang sudah ✅), dan
"Pelayanan bersama CG" (perlu klarifikasi maksudnya). Juga belum ada: cara
menurunkan/membatalkan status seorang Kandidat Leader (termasuk mencabut
akses Panel Admin yang sudah diberikan ke akunnya) — promosi saat ini hanya
jalan satu arah, ke atas.

**Menunggu Super Admin (§5.10):** mengedit data anggota yang sudah tersimpan,
daftar Leader CG sebagai halaman terpisah, data calon peserta Second
Coaching, kirim piagam kelulusan (kemungkinan di luar cakupan mockup ini),
dan tempat mengelola renungan harian + Warta Jemaat.

**Masih perlu dikonfirmasi pada revisi v3 (§5.12, Decision Log #19; sudah dibangun dengan asumsi, bisa diubah):** streak
berlogo akar — kehadiran komsel atau Temu Firman?; daftar pelayanan Presensi
vs. "Ajukan Pelayanan" (dua taksonomi berbeda); definisi Bertumbuh baru dan
ambang tingkat Berbuah; sejauh mana profil boleh diubah sendiri (membalik
Decision #9); apakah jobdesk Pengurus CG yang diedit Leader berlaku per CG.

**Menunggu Coach (§5.11):** kategori jadwal terpisah untuk "Jadwal
Pembinaan" — saat ini memakai kategori "Coaching" yang sama dengan First/
Second Coaching milik member biasa, jadi bercampur di halaman Jadwal
(`/jadwal`) semua orang; belum ada cara memfilter atau memisahkan keduanya.
Juga belum ada: satu CG dibina lebih dari satu Coach sekaligus (saat ini
satu CG = satu Coach), dan statistik per-CG terpisah di dalam tab Statistik
Coach (saat ini hanya rata-rata kehadiran yang dipecah per CG — tiga tangga
pertumbuhan lainnya digabung semua CG jadi satu angka, tidak per-CG).

**Lain-lain:**
- **Doa / Jadwal final treatment** — currently hidden from member nav only
  (Decision Log #6). Awaiting the user's fuller detail before deciding
  whether to remove entirely, relocate content into another page, or restore
  as secondary nav items.
- **Full "Registrasi member baru" form** (Data Pribadi + Data Gerejawi, photo
  upload, edit-profile-except-email, forgot-password) — deferred per
  Decision Log #3; current registration is intentionally minimal.
- **Creating a Ketua Komsel/Super Admin account doesn't assign leadership.**
  Super Admin can create an `admin`-role account via Data User, but making
  that person actually lead a specific CG still needs a separate step (the
  Komsel tab's leader-reassignment dropdown) — account creation alone
  doesn't wire the two together.
- **No "resend/regenerate password" or delete-user action** — once created
  or approved, an account's password is only ever shown once at creation
  time; there's no admin UI to look it up again or issue a new one.
- **No admin UI yet to set Shema Growth completion dates or manage "Training
  Gerejawi Lainnya"** — per Decision Log #9, Profil is now read-only for
  members, but nothing on the admin side writes this data either (today it's
  only ever seeded). Whoever is supposed to maintain it (Ketua Komsel? Super
  Admin?) needs a form somewhere — likely the same place as the other
  member-editing gaps above.

## 10. Out of Scope

- Real backend / persistence beyond `localStorage` (this is a lo-fi,
  frontend-only prototype by explicit original request).
- Real authentication/security. (Mobile app: passwords are stored only as salted hashes and data is
  encrypted at rest — see `mobile/SECURITY.md` — but server-side auth, RBAC and OTP remain out of scope.)
- Real audio playback for Baca Alkitab (UI affordance only).
- The church's public marketing website / SDA info landing page.
- Push notifications, WA integration, or any external messaging.
