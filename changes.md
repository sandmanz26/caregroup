# Changes — Care Group App (Shema)

> Every implemented request gets an entry here, newest first. This is a
> record of *what shipped*; see [prd.md](prd.md) for *what the product is*
> and the running Decision Log for how conflicting/ambiguous requests were
> resolved.
>
> Dates below reflect when each entry was written into this file. Entries
> from before this file existed were backfilled on 2026-09-03 from session
> history and share that date, since per-request historical timestamps
> weren't tracked prior to this point.

---

## 2026-12-23 (11) — Mobile: cleanup legacy mock/store + finalisasi struktur

- **Dihapus**: `mobile/src/store/*` (AppProvider/reducer/initialState/persistence), `domain/data/seed.ts`, `domain/credentials.ts`, `domain/session.ts`, `domain/throttle.ts`, `platform/auth.ts`, `platform/credentials.ts`, `platform/session.ts`, `platform/sync.ts`, `platform/config.ts`, serta test legacy yang bergantung pada mock tersebut.
- **Domain logic dipertahankan/dirapikan**: konstanta katalog runtime dipindah ke `domain/logic/constants.ts`; `capacity/members/notifications` tidak lagi import seed; `averageAttendancePct/avgAttendanceStatus` dipindah ke `logic/attendance.ts`; `nextMilestoneEvent` dipindah ke `logic/events.ts`; `StatistikSummary` ke `domain/types.ts`; `notifications` menerima announcements dari API.
- **Runtime storage**: `platform/storage.ts` dirampingkan (hanya SQLCipher KV + fallback memory, tanpa migrasi payload mock lama); `SECRET_KEYS` disisakan `dbKey`. `STARTUP` pindah ke `infrastructure/config/appConfig.ts`; `PrivacyShield` tidak lagi memakai `DEMO_MODE`.
- **Dokumentasi**: `mobile/README.md` & `mobile/SECURITY.md` disesuaikan (runtime 100% API + offline sync). Test sekarang 6 suite / 67 test (domain logic murni, validation, clipboard, auth/data/sync DTO+mapper); `typecheck`, `lint`, test lulus.

---

## 2026-12-23 (10) — Mobile: antrean mutation offline (outbox) + optimistic update

- **Offline mutation helper**: `application/sync/offlineMutation.ts` + `syncTrigger.ts`.
  - Jika offline (atau request gagal karena jaringan), mutation dipetakan ke aksi `/sync/push`, disimpan ke outbox terenkripsi, dan langsung memperbarui cache React Query (optimistic).
  - Jika online, mutation tetap memanggil endpoint REST biasa; aksi online-only (login/register, createUser/approvePendingRegistration/promoteMember) tidak diantrekan.
  - `SyncProvider` mendengarkan trigger untuk langsung push outbox + pull snapshot saat online kembali.
- **Hook mutation yang memakai outbox**: attendance (toggle + catatan), meeting (tambah/edit), deskripsi/jobdesk CG, tambah anggota/CG/assign leader/coach/pindah anggota, event, materi, invitation, prayer (tambah/doakan), renungan (like/komentar/check-in), transfer (buat/resolve), pengajuan pelayanan (submit/review), presensi pelayanan, reject pendaftar. Hasil optimistic untuk like/pray/checkin dihitung dari cache saat ini.
- **Verifikasi**: `typecheck`, `lint`, `npm test -- --runInBand` (14 suite, 188 test) lulus.
- **Sisa**: cleanup file legacy `store/` + `domain/data/seed.ts` + `platform/auth|credentials|session|sync|config` (masih dipakai test lama) dan verifikasi pada perangkat.

---

## 2026-12-23 (9) — Mobile: RemoteSyncService, cache snapshot terenkripsi, dan pelepasan AppProvider

- **Sync domain/infrastructure**: `domain/entities/sync.ts`, `domain/repositories/SyncService.ts`, `infrastructure/api/dto/sync.ts` (zod push/pull + schema snapshot lengkap), `infrastructure/sync/remoteSyncService.ts` (`POST /sync/push`, `GET /sync/pull?since=`), `infrastructure/sync/syncCache.ts` (hydrate seluruh cache React Query dari snapshot role-scoped), `infrastructure/sync/syncStorage.ts` (cursor + snapshot + outbox di SQLCipher lewat `encryptedKv`).
- **SyncProvider**: saat login memulihkan snapshot terenkripsi dulu (bisa dibaca offline), push outbox pending, pull snapshot terbaru, simpan cursor + snapshot; sinkron ulang saat koneksi kembali; bersihkan cache + storage sync saat logout/unauth. State sync di `application/sync/syncStore.ts`; font scale pindah ke `application/ui/uiStore.ts` (Zustand, tersimpan terenkripsi).
- **Root layout**: `AppProvider` legacy tidak lagi dipasang; provider runtime kini `QueryProvider → AppServicesProvider → AuthProvider → SyncProvider`. `PengaturanScreen` memakai ui/sync store (tanpa `useApp`). Semua komponen fitur sudah tidak memakai `useApp`/seed untuk data (kecuali file legacy store/tests).
- **Catatan offline-first**: baca data offline via snapshot + cache React Query sudah aktif; `RemoteSyncService.push` + penyimpanan outbox siap, tetapi hook mutation saat ini masih memanggil API langsung (antrean mutation offline otomatis adalah langkah berikutnya).
- **Verifikasi**: `typecheck`, `lint`, `npm test -- --runInBand` (14 suite, 188 test) lulus; test `syncDto.test.ts` ditambah.

---

## 2026-12-23 (8) — Mobile: panel Super Admin, Coach, dan Home memakai API

- **Repository/mutation baru**: `UserRepository` (`GET/POST /users`, pending registrations approve/reject), perluasan `CareGroupRepository` (`listCareGroupDetails`, `createCareGroup`, `assignLeader`, `assignCoach`, `moveMember`), `MateriRepository.createMateri`, `TransferRepository.listMyTransfers`; hook React Query user/caregroup/materi/transfer terkait.
- **Panel Super Admin penuh API**: `SuperPanel` (counts dari applications/transfers/pending), `KomselTab` + `CareGroupCard` + `NewCareGroupForm` (detail semua CG, assign leader/coach, buat CG + kategori meta), `PesertaTab` (semua CG detail, tambah anggota, pindah anggota, transfer requests API), `DataUserTab` + `CreateUserForm` + `UserList` + `PendingRegistrationsCard` (list/create user, approve/reject dengan one-time secret), `MateriTab` (list + create), `PengajuanTab`, `RekapTab` (`GET /pelayanan/recap`), `EventTab`/`CoachingTab` (events API).
- **Panel Coach penuh API**: `CoachPanel` pakai `useCareGroupDetailsQuery`; `StatistikTab` API; `JadwalPembinaanTab` events API.
- **Home & navigasi**: `HomeScreen`, `RoleHomes` (Super/Coach/Member tanpa CG), `HomeHeader` (notifikasi diturunkan dari query API; `buildNotifications` menerima `announcements`), `AttendanceReminderCard`, `RecentActivityCard`, `WartaAndContacts` (leader phone + church contacts dari meta), `MembershipCard`, `ServiceJourneyCard`, `TemuFirmanScreen`, `JadwalScreen`, `CoverageCards`, `EventTab` memakai meta/hooks API (tidak lagi import seed untuk data). Tabs layout, `RequireRole`, `AdminScreen` memakai auth store.
- **Test**: mapping user/pending/created-user ditambah di `dataDto.test.ts`. `typecheck`, `lint`, 186 test lulus.
- **Sisa legacy**: `PengaturanScreen` (font scale/outbox lokal), root layout (`useApp` untuk fontScale + hydration legacy), `AppProvider`/reducer/seed/platform sync lokal, dan `RemoteSyncService` belum disambungkan.

---

## 2026-12-23 (7) — Mobile: panel Leader, Presensi, Tentang/Ajukan Pelayanan, Profil penuh API

- **Repository/mutation baru**:
  - `CareGroupRepository`: `addMember`, `promoteMember`.
  - `EventRepository`: `createEvent`.
  - `TransferRepository` (`GET/POST /transfer-requests`, `PATCH /transfer-requests/:id`).
  - `ServiceApplicationRepository` (`GET/POST /service-applications`, `PATCH /service-applications/:id/reviewed`).
  - `PelayananRepository` (`GET /pelayanan/checkins/me`, `POST /pelayanan/checkins`, `GET /pelayanan/checkins`, `GET /pelayanan/recap`).
  - Hook React Query: `useAddMemberMutation`, `usePromoteMemberMutation`, `useCreateEventMutation`, modul `transfer`, `service-application`, `pelayanan`.
- **Panel Leader kini penuh API**: `LeaderPanel` (detail CG + hitung pengajuan), `PesertaTab` (tambah anggota, promosi, transfer request + daftar CG dari directory), `KehadiranTab` (attendance mutation), `ProfilTab` (deskripsi/jobdesk), `StatistikTab` (`/care-groups/statistics`), `PengajuanTab` + `ApplicationCard` (list + toggle reviewed), `PresensiTab` (list check-in), `JadwalKomselTab` + `EditMeetingSheet` (tambah/edit pertemuan), `JadwalKhususTab` (events API); `SaveTextCard`/`EventForm` mendukung async + error/loading.
- **Layar lain penuh API**: `ProfilScreen` + `ProfileSections` (auth user + meta + growth + events + my pelayanan + care group name; tanpa `useApp`/seed), `PresensiScreen` (`useMetaQuery`, `useMyPelayananQuery`, `useCreatePelayananMutation`; tanpa `useApp`), `TentangScreen` + `ApplySection` (`useMetaQuery`, `useServiceApplicationsQuery`, `useSubmitServiceApplicationMutation`).
- **Event tab Super/Coach**: `EventTab`, `CoachingTab`, `JadwalPembinaanTab` memakai `useEventsQuery` + `useCreateEventMutation` (list sudah API).
- **Test**: mapping transfer/service application/pelayanan ditambah di `dataDto.test.ts`. `typecheck`, `lint`, test 185 lulus.

---

## 2026-12-23 (6) — Mobile: Care Group tab + attendance/jobdesk/invitation mutations

- **Data layer**: `CareGroupRepository` ditambah mutasi `updateAttendance`, `addMeeting`, `updateMeeting`, `setDescription`, `setJobdesk`; `MeRepository` ditambah `createInvitation`; zod DTO request/response (`careGroup.ts`, `me.ts`) + implementasi axios.
- **Application hooks**: `application/care-group/mutations.ts` (`useUpdateAttendanceMutation`, `useAddMeetingMutation`, `useUpdateMeetingMutation`, `useSetCgDescriptionMutation`, `useSetJobdeskMutation`), `application/me/mutations.ts` (`useAddInvitationMutation`); invalidasi cache care-group/events/me setelah mutasi.
- **Layar/komponen dipindah ke API**:
  - `KomselScreen` → auth store + `useCareGroupDetailQuery` + `useMateriQuery`; loading/error state; tanpa `useApp`.
  - `InfoUmum` → `useMetaQuery` + `useCareGroupDirectoryQuery` (bukan seed `cgGeneralInfo`).
  - `Jobdesk` → meta `cgRoleJobdesk`/`defaultPengurusJobdesk`.
  - `Pertumbuhan` → `useMyInvitationsQuery`, `useAddInvitationMutation`, `useMyJourneyQuery`, `useMetaQuery`.
  - `FaithfulJourneyCarousel` → `useMyJourneyQuery` + `useMetaQuery` (tidak lagi menghitung dari store lokal).
  - `AttendanceMeetingCard` & `AbsentNote` → `useUpdateAttendanceMutation` (toggle hadir + catatan tidak hadir via API, debounce tetap).
- **Verifikasi**: `npm run typecheck`, `npm run lint`, `npm test -- --runInBand` (13 suite, 184 test) lulus.

---

## 2026-12-23 (5) — Mobile: slice Prayer + Renungan (Temu Firman) dengan mutations

- **Data layer**: kontrak `PrayerRepository` dan `RenunganRepository`; tipe `Renungan` diperluas (`image.url`, `likedByMe`, `read`) dan `Prayer` (`prayedByMe`); zod DTO + mapper (`dto/renungan.ts`, `dto/prayer.ts`, `contentMapper.ts`); implementasi axios:
  - Renungan: `GET /renungan`, `GET /renungan/:id`, `POST /renungan/:id/like`, `POST /renungan/:id/comments`, `POST /renungan/:id/checkin`
  - Prayers: `GET /prayers`, `POST /prayers`, `POST /prayers/:id/pray`
- **Application hooks** (`application/renungan/queries.ts`, `application/prayer/queries.ts`): `useRenunganListQuery`, `useRenunganDetailQuery`, `useToggleRenunganLikeMutation`, `useAddRenunganCommentMutation`, `useRenunganCheckinMutation`, `usePrayersQuery` (hanya aktif untuk Coach/Super Admin), `useCreatePrayerMutation`, `usePrayMutation`; cache React Query diupdate/invalidasi setelah mutation.
- **Layar/komponen dipindah ke API**: `DoaScreen` (list, tambah, doakan + state loading/error; kategori dari `/meta`), `TemuFirmanScreen` (list + status selesai dari `read`), `RenunganDetail` (like, komentar 1x, tandai selesai via check-in; tanpa `useApp`), `TemuFirmanCard` di Home.
- **Test**: test mapping renungan + prayer (per-user flags) di `dataDto.test.ts`; `typecheck`, `lint`, `npm test -- --runInBand` lulus (13 suite, 184 test).

---

## 2026-12-23 (4) — Mobile: slice Event, Announcement, Materi + wiring layar read-only

- **Data layer baru**: kontrak `EventRepository`, `AnnouncementRepository`, `MateriRepository`; zod DTO + mapper (`infrastructure/api/dto/{event,announcement,materi}.ts`, `mappers/contentMapper.ts`), implementasi axios (`GET /events`, `/announcements`, `/materi`), query keys, dan hook `useEventsQuery`, `useAnnouncementsQuery`, `useMateriQuery`; semua repository didaftarkan di `AppServicesProvider`.
- **Layar/komponen yang dipindah ke API**:
  - `JadwalScreen` → `useEventsQuery()` (loading/error/empty state).
  - `AnnouncementsCard` → `useAnnouncementsQuery()` (tidak lagi import `announcements` dari seed; loading/empty state).
  - `KomselScreen` tab Materi → `useMateriQuery()`.
  - `ProfilScreen` GrowthCard events → `useEventsQuery()` (growth/training sudah API dari slice sebelumnya).
- **Test**: `dataDto.test.ts` ditambah test mapping event/announcement/materi. `typecheck`, `lint`, `expo test -- --runInBand` lulus (13 suite, 183 test).

---

## 2026-12-23 (3) — Mobile: data layer clean architecture (Meta, Care Group, Me) + React Query hooks

- **Domain**: `src/domain/entities/careGroup.ts` (`CareGroupSummary`, `CareGroupDetail`, `MeetingDetail` dengan `locked`, `ActivityPhotoDetail.url`, `CareGroupDirectoryItem`, `CareGroupStatistics`), `entities/meta.ts` (`AppMeta`), `entities/me.ts` (`MyJourney`, `MyGrowth`, `MyInvitation`); kontrak `domain/repositories/{CareGroupRepository,MetaRepository,MeRepository}.ts`. `OtherTraining.date` kini `DateString | null` mengikuti DTO backend.
- **Infrastructure**: zod DTO + mapper untuk `care-groups`, `me`, `meta`; implementasi `CareGroupRepositoryImpl` (`GET /care-groups`, `/directory`, `/statistics`, `/:id`), `MetaRepositoryImpl` (`GET /meta`), `MeRepositoryImpl` (`GET /me/journey`, `/growth`, `/invitations`); semua response divalidasi zod lewat `parseApiResponse` dan dipetakan ke entity domain.
- **Application**: `AppServicesProvider` menggantikan `AuthServicesProvider` (satu composition root untuk auth + meta + care group + me); hook React Query `useMetaQuery`, `useCareGroupsQuery`, `useCareGroupDirectoryQuery`, `useCareGroupDetailQuery`, `useCareGroupStatisticsQuery`, `useMyJourneyQuery`, `useMyGrowthQuery`, `useMyInvitationsQuery`; query keys terpusat di `application/queryKeys.ts`; hook hanya aktif saat auth terautentikasi.
- **Tests**: test baru `dataDto.test.ts` (validasi + mapping care group detail/statistics, meta, me journey/growth/invitations). `npm run typecheck`, `npm run lint`, `npm test -- --runInBand` (13 suite, 182 test) lulus.
- **Layar pertama memakai hook baru**: `ProfilScreen` kini mengambil `growthDates` + `otherTrainings` dari `useMyGrowthQuery()` (`GET /me/growth`), bukan store lokal; bagian lain masih legacy. `.env` lokal terdeteksi oleh Expo CLI; gunakan `.env.local` sesuai `.env.example`.

---

## 2026-12-23 (2) — Mobile: fondasi clean architecture + integrasi auth API

- **Dependency baru (`mobile/`)**: `zod`, `@tanstack/react-query`, `axios`, `zustand` (via `npx expo install -- --legacy-peer-deps`, `node_modules` mobile di-install ulang).
- **Clean architecture mulai diterapkan** — `src/domain/entities/auth.ts`, `src/domain/repositories/AuthRepository.ts`, `src/application/auth/` (`authStore` Zustand, `AuthServicesProvider`, hook `useLoginMutation`, `useRegisterMutation`, `useLogout`, `useUpdateProfileMutation`, `useChangePasswordMutation`), `src/infrastructure/` (`api/client.ts` axios + interceptor refresh single-flight, `api/dto/auth.ts` zod, `api/errors.ts` normalisasi error backend, `api/mappers/authMapper.ts`, `config/env.ts` validasi `EXPO_PUBLIC_API_URL`, `storage/authSessionStorage.ts` SecureStore, `query/queryClient.ts` + koneksi AppState/expo-network), `src/presentation/providers/` (`QueryProvider`, `AuthProvider`), dan `src/infrastructure/repositories/AuthRepositoryImpl.ts`.
- **Auth mobile kini 100% API**: login/register/logout/refresh/me/ubah profil (`PATCH /users/me`)/ubah sandi (`POST /auth/change-password` dengan refreshToken aktif). Access/refresh token + user cache di SecureStore (`shema.auth.session.v2`), idle timeout 30 mnt & max age 30 hari dipertahankan, revalidasi `/auth/me` saat online tapi user cache tetap dipakai saat offline, 401 → refresh single-flight → retry; error backend (`LOGIN_LOCKED` + `retryAfterSec`, validasi, dll) dinormalisasi ke `ApiError`.
- **Layar auth/profil diperbarui**: `LoginScreen` tanpa daftar akun demo + lockout dari error server; `RegisterScreen` memakai `POST /auth/register`; `PengaturanForms` profil/sandi memakai mutation API; `PengaturanScreen` tanpa card "Reset data demo"; logout di `HomeHeader` & `ProfilScreen` memakai `useLogout` (clear SecureStore + `queryClient.clear()`).
- **Bridge sementara**: `AppProvider` lama tidak lagi mengelola sesi/auth; ia hanya menyalin `authUser.id` dari auth store ke reducer lokal agar layar yang belum dimigrasi tetap bisa dibuka sampai fase data. `extra.demoMode` dihapus dari `app.json`/`app.config.ts`/`eas.json`. `.env.example` ditambah (`EXPO_PUBLIC_API_URL`).
- **Verifikasi**: `npm run typecheck`, `npm run lint`, `npm test -- --runInBand` (12 suite, 177 test, termasuk test baru DTO+mapper auth) semua lulus. Belum diuji di simulator/perangkat (blocker build masih sama) dan layar data lain belum memakai API.

---

## 2026-12-23 — Backend API: sync offline-first, upload multer, dan penyesuaian akses mobile

- **Offline-first sync (`backend/src/modules/sync/`)** — `POST /api/v1/sync/push` dan `GET /api/v1/sync/pull?since=` sesuai kontrak `mobile/src/platform/sync.ts`. Push memproses entry berurutan, idempoten per `(userId, entry.id)` lewat tabel `SyncOperation` (status `applied`/`rejected`, error aman tanpa PII), mengembalikan `acks` + `cursor`; maksimal 100 entry/request. Action mobile yang didukung dipetakan ke service yang sudah ada dengan RBAC server (termasuk `toggleAttendance`, `toggleApplicationReviewed`, `setPengurusJobdesk`, `addMateri`, dll). Aksi yang menerbitkan kata sandi sementara/pendaftaran publik (`createUser`, `approvePendingRegistration`, `promoteMember`, `registerUser`) ditolak `SYNC_ACTION_ONLINE_ONLY` (harus online). Pull mengembalikan snapshot data scoped per peran (`{ type: 'snapshot', data }`) bila cursor berbeda; tabel `SyncRevision` global dinaikkan setiap mutasi authenticated sukses (hook `onSend` di `plugins/audit.ts`, sync push bump sendiri).
- **Upload file via multer (`backend/src/modules/uploads/`)** — `POST /api/v1/uploads` (`multipart/form-data` field `file`, gambar JPG/PNG/WEBP/GIF/HEIC, default maks. 5 MB via `UPLOAD_MAX_FILE_SIZE_MB`) → `{ filename, url, mimeType, size }`; `GET /api/v1/uploads/:filename` (auth) menyajikan file. Disimpan di disk lokal `UPLOAD_DIR` (default `uploads/`, gitignored). Integrasi Fastify 5 ↔ multer lewat content-type parser `multipart/form-data` + `request.raw`/`reply.raw`; error multer dipetakan ke envelope error konsisten (`FILE_TOO_LARGE`, `INVALID_FILE_TYPE`, `FILE_REQUIRED`).
- **URL gambar di data** — `ActivityPhoto.url`, `Renungan.imageUrl`, dan `announcements.images[].url` (JSON) opsional; schema Prisma + migrasi `20261223000000_sync_uploads`. `POST /care-groups/:id/activity-photos` menerima `url`; `POST/PATCH /renungan` menerima `imageUrl`; pengumuman menerima `images[].url`.
- **Penyesuaian akses mobile** — `GET /events` kini boleh dibaca semua role login (read-only) untuk jadwal milestone Shema Growth (create/update/delete tetap staff); `GET /care-groups/:id` untuk `jemaat` tetap menyembunyikan kontak anggota lain tetapi mengirim `phone` Leader CG-nya untuk Contact Us; endpoint baru `GET /transfer-requests/me` untuk riwayat permintaan pindah CG milik anggota sendiri.
- **Verifikasi**: `npm run typecheck`, `npm test` (25 test), `npm run build` lulus; integrasi Fastify+multipart diuji manual dengan `app.inject`. Smoke test diperbarui (assertion event member, kontak Leader, `/transfer-requests/me`, push/pull idempoten) tetapi belum dijalankan karena butuh MySQL ter-seed. Detail: `backend/README.md`; keputusan: `prd.md` Decision Log #26.

---

## 2026-12-21 — Backend API (`backend/`): Fastify + Prisma + MySQL + TypeScript + Zod

- **Folder baru `backend/`** — REST API lengkap untuk domain Shema (terpisah dari `src/`, `hifi/`, `mobile/`).
  Stack: Node.js + **Fastify 5**, **Prisma 6** (MySQL), **TypeScript** strict, **Zod 4**, Argon2id, `jose` (JWT),
  `@fastify/helmet`, `@fastify/cors`, `@fastify/rate-limit`.
- **Arsitektur berlapis per modul** (`src/modules/<modul>/`): `*.routes.ts` (router) → `*.controller.ts`
  (validasi Zod + HTTP) → `*.service.ts` (usecase/business logic + transaksi) → `*.repository.ts` (query Prisma)
  → Prisma/MySQL; ditambah `src/domain/` (aturan murni: tanggal, tier, attendance, promosi, journey, rekap,
  validasi), `src/lib/` (error, password, token, clock, presenter), `src/plugins/` (auth/RBAC, error handler,
  audit), `prisma/schema.prisma` + migrasi awal + `prisma/seed.ts` (port data demo frontend), `tests/`
  (Vitest 25 test) dan `scripts/smoke.ts` (uji integrasi 83 request terhadap MySQL sungguhan — lulus).
- **Model Prisma (24 model):** User, RefreshToken, PendingRegistration, CareGroup, Member, Meeting, Attendance,
  ActivityPhoto, Event (tertaut `meetingId` ke pertemuan), Materi, Announcement, Prayer, PrayerPrayed, Renungan,
  RenunganLike, RenunganComment, BibleReadingCheckin, GrowthDate, OtherTraining, Invitation, ServiceApplication,
  PelayananCheckin, TransferRequest, AuditLog.
- **Modul API** (`/api/v1`): auth (register/login/refresh rotasi + reuse detection/logout/me/change-password),
  users (profil + manajemen akun & approve/reject pendaftar untuk Super Admin), care-groups (directory, detail
  scoped per peran, CRUD CG, anggota, promosi, pertemuan, kehadiran, deskripsi, jobdesk, foto, statistik),
  transfers, events, renungan (like/komentar/check-in + CRUD Super Admin), materi, announcements, prayers
  (anonim default, "Doakan" idempoten), pelayanan (presensi + rekap), service-applications, me (journey, growth,
  pelatihan, invitations), meta, health. Envelope sukses `{ data, meta? }`, error `{ error: { code, message, details? } }`.
- **Keamanan server:** Argon2id, access token JWT 15 mnt + refresh token opaque 30 hari (hash SHA-256 di DB,
  rotasi + deteksi reuse), throttle login per akun tersimpan di DB (5× → 60 dtk) + rate limit per IP, RBAC di
  route **dan** otorisasi resource di service, normalisasi nomor WA kanonik, validasi zod ketat, audit log
  mutasi (tanpa body/PII), error 500 generik. Seed demo memakai `demo123`.
- **Perbaikan aturan bisnis di server** (yang di frontend masih gap): edit pertemuan ikut memperbarui event
  Jadwal tertaut (T6); stage `Member Care Group` naik otomatis setelah 4 kehadiran pertemuan lampau (T5);
  pindah CG menurunkan akun `admin` tertaut menjadi `jemaat`; kode KKNN dibuat untuk CG baru; validasi tanggal
  lahir; password policy baru 8–128 huruf+angka; rekap dan statistik dihitung server.
- **Belum termasuk:** integrasi frontend ke API, endpoint `/sync/push` & `/sync/pull`, upload foto asli,
  OTP/WA. Detail arsitektur, env, daftar endpoint, dan cara menjalankan: `backend/README.md`. Diputuskan di
  `prd.md` Decision Log #25.

---

## 2026-12-15 — Serah terima (HANDOVER.md) + dokumen design sign-off

- **`HANDOVER.md` baru di root**: peta repo, proses kerja wajib, status tiap bagian (lo-fi, hi-fi,
  mock, sign-off, mobile), keputusan klien yang tertunda, temuan, blocker build mobile (Xcode 26.2,
  jaringan memblokir Gradle/Maven) beserta catatan lingkungan, server preview, langkah berikutnya.
- **`design-signoff/`** (dibuat 6–14 Des, baru di-commit sekarang): `index.html` + 95+52 screenshot
  mobile hi-fi, PDF berwarna 70 hlm, hitam-putih 70 hlm, dan **hitam-putih ringkas 21 hlm untuk
  dicetak**. Tiap layar memuat Tujuan, Interaksi, Fungsi & aturan bisnis; ada ringkasan per peran,
  matriks hak akses, keputusan terbuka a–e, temuan 1–10. Lembar tanda tangan hanya **Tim SDA GKI
  Gejayan** dan **Developer**. Skrip pembuat ulang di `design-signoff/print/` dan `capture.mjs`.
- **`mobile/`** (dibangun 9–10 Des, baru di-commit sekarang): lihat entri 2026-12-10 di bawah dan
  `mobile/README.md`. Belum pernah dijalankan di perangkat.

---

## 2026-12-10 (2) — Mobile (`mobile/`): perbaikan temuan audit

- **Konfigurasi**: `react-native-worklets` (peer reanimated 4), `expo-clipboard`, `react-dom`; `metro.config.js`
  hanya memakai `node_modules` proyek mobile (parent diblokir lewat `blockList`), Jest `roots`/`moduleDirectories`,
  `expo.autolinking.searchPaths` → `npx expo-doctor` 20/20. Channel EAS dihapus (butuh akun EAS untuk
  `expo-updates`); `android.blockedPermissions` untuk izin yang tak dipakai.
- **Error handling**: `ErrorBoundary` (layar "Coba lagi") di layout root dan `(app)`; error font → font sistem;
  timeout startup 8 dtk agar splash tak menggantung.
- **Guard peran**: `RequireRole` + `ROUTE_ROLES` (`src/domain/logic/access.ts`) untuk `/admin`, `/jadwal`, `/doa`,
  tab Presensi; `PresensiScreen` menerima `inStack` dari dua route wrapper.
- **Kata sandi sekali-pakai**: `OneTimeSecret` (tersamarkan, Tampilkan/Salin, hilang 60 dtk / background / unmount,
  clipboard dibersihkan) di Buat User, Pendaftar Baru, dan Naikkan ke Kandidat Leader.
- **Pokok doa**: `careGroupId` + `isAnonymous` (skema persistence v3 + migrasi), toggle "Kirim sebagai anonim"
  (default aktif), tampilan "Anonim", FlatList + empty state.
- **Input**: `TextField` default `maxLength` (200/1000), trim saat submit, validasi Nomor WA inline, tanggal lahir
  divalidasi kalender sungguhan (tolak 02-30) lewat validator bersama.
- **Duplikasi**: komponen kehadiran digabung di `features/shared/attendance/` (`canEdit`, simpan catatan
  ter-debounce); aturan bisnis pindah ke `src/domain/logic` (ulang tahun 30 hari, `isMemberStage`,
  `latestIncompleteMeeting`, `greetingName`, `nextMilestoneEvent`, `canApplyForPelayanan`, `dateOptions`) + tes.
- **Tipe/performa/token/a11y**: `SelectField<T>` generik, `AppHref` bertipe; daftar Peserta (SectionList) dan
  Anggota (FlatList) divirtualisasi, `home/cards` dipecah per kartu; token `onPrimary`/`glass`/`primaryGradient`;
  Sheet hitSlop ≥44pt, StatusBar deklaratif, perilaku keyboard Android; istilah "Kata sandi" seragam.

---

## 2026-12-10 — Mobile (`mobile/`): keamanan & kesiapan produksi

Aplikasi mobile menyimpan data pribadi anggota, jadi penyimpanan dan autentikasi diperkeras
(detail: `mobile/SECURITY.md`):
- **Penyimpanan terenkripsi**: `expo-sqlite` + SQLCipher; kunci 256-bit di SecureStore
  (`WHEN_UNLOCKED_THIS_DEVICE_ONLY`). Payload lama AsyncStorage dimigrasikan sekali lalu dihapus.
- **Kredensial**: tidak ada kata sandi plaintext di state; hash SHA-256 bergaram + iterasi + pepper
  (pengganti sementara sampai ada auth server). `loginDemo(userId)` hanya ada saat mode demo.
- **Sesi & login**: sesi di SecureStore, idle timeout 30 menit, 5 gagal masuk → kunci 60 detik,
  pesan galat generik, Nomor WA dinormalisasi, kebijakan sandi baru (min. 8, huruf + angka),
  validator terpusat di `src/domain/validation.ts`.
- **Mode demo** (`extra.demoMode`, `SHEMA_DEMO_MODE=false` di EAS production): menyembunyikan daftar akun
  demo dan "Reset data demo".
- **Privasi**: tampilan disamarkan di app switcher (iOS), FLAG_SECURE (Android) saat masuk non-demo.
- **Offline**: banner offline, outbox perubahan terenkripsi + `SyncService` (saat ini hanya lokal),
  jumlah perubahan tertunda di Pengaturan; tel:/Share gagal dengan pesan jelas.
- Log: `src/platform/log.ts` (no-op di rilis). Unit test untuk validator, hash, throttling, sesi, outbox, migrasi.

Perubahan perilaku yang terlihat: pembuatan akun (Buat User, setujui pendaftar, naikkan ke Kandidat
Leader) kini asinkron; kata sandi baru minimal 8 karakter (huruf + angka).

---

## 2026-10-22 (2) — Hi-fi React: rapikan Pengumuman, Contact Us, dan form

Masukan dari tangkapan layar (tiga bagian tidak rapi):
- **Pengumuman**: baris daftar gaya mobile — tanggal kecil di atas judul,
  isi dipotong 2 baris, chevron di kanan, jarak antar-baris lega. `Badge`
  tidak lagi pecah ke dua baris (`whitespace-nowrap`).
- **Contact Us**: komponen `ContactRow` — nama, peran, dan nomor di kiri;
  tombol telepon bulat hijau 44pt di kanan (nomor tidak terpotong lagi).
- **Form**: di layar ponsel semua grid `sm:grid-cols-2` jadi satu kolom;
  `select` rata kiri dengan padding sama seperti input dan chevron sendiri
  (tidak terpotong "Pilih Care Grou…").

---

## 2026-10-22 — Hi-fi React (`hifi/`, URL utama) terasa seperti aplikasi mobile

Masukan: "UI masih kaku seperti apps dari website, mau lebih ke UI mobile apps".
Hanya `hifi/` yang diubah; isi & logika halaman tetap sama dengan lo-fi.

- **Selalu selebar ponsel.** Sidebar desktop dan bar logo atas dihapus. Di layar
  ≥ 768px aplikasi tampil di bingkai ponsel 390×844 (`DeviceFrame.jsx`: status
  bar, dynamic island, home indicator); di ponsel sungguhan penuh layar.
- **Tab bar 5 menu**: Anggota = Home · Care Group · Firman · Presensi · Profil;
  Leader/Super Admin/Coach = Home · Care Group · Firman · Admin · Profil.
  Jadwal, Doa, Pengaturan, Tentang (dan Presensi untuk non-anggota) menjadi
  layar bertumpuk dengan nav bar "‹ Kembali" (blur), dibuka dari ikon Home/Profil.
  Tautan "‹ Profil/Kembali" di dalam halaman dihapus.
- **Pola native**: large title 30px; header Home menempel ke tepi atas dengan
  status bar putih; kartu tanpa garis tepi, sudut 20px; tab panel admin jadi
  chip geser; Faithful Journey jadi carousel geser; bottom sheet di dalam
  layar ponsel dan menutupi tab bar; layar baru mulai dari atas.
- **Sentuhan**: efek tekan (scale) menggantikan hover, input 16px (tanpa zoom
  iOS), tombol & input ≥ 46px, ikon tab membesar-kecil saat ditekan.
- Perbaikan: animasi masuk halaman kini `fill-mode: backwards` supaya
  `transform` tidak mengurung bottom sheet (`position: fixed`).
- Diverifikasi di browser (bingkai desktop + 375px): Login → Home Anggota &
  Ketua Komsel, Pengaturan, Program CG + sheet Anggota, Panel Leader
  (Statistik). Build & lint bersih (2 peringatan lama).

---

## 2026-10-21 — URL utama = hi-fi React, lo-fi pindah ke `/lofi`

Permintaan: lo-fi ditaruh di URL khusus, URL utama diganti hi-fi. Hi-fi yang
dipilih: **React `hifi/`** (bukan mock statis `full_design_v3/`).

- `npm run build` kini membangun dua aplikasi: `hifi/` → `dist/` (root) lalu
  `src/` → `dist/lofi/`. `build:lofi` = build lo-fi saja.
- Lo-fi: `base: '/lofi/'` di `vite.config.js`, `BrowserRouter basename`, dan
  path logo/gambar Faithful Journey memakai `import.meta.env.BASE_URL`.
  Dev server lo-fi kini di `http://localhost:9500/lofi/`.
- `vercel.json` baru: output `dist`, rewrite SPA untuk `/lofi/*` dan root.
- `tools/serve-dist.mjs` + entri `prod-preview` (port 9900) untuk menguji
  hasil build dengan aturan rewrite yang sama.
- Hasil: `caregroup.vercel.app/` → hi-fi, `caregroup.vercel.app/lofi/` → lo-fi
  (tautan lama seperti `/login` kini membuka hi-fi). Keduanya satu domain
  sehingga berbagi `localStorage` (sesi login & data mock sama).
- Diverifikasi lokal: `/login` (hi-fi) dan `/lofi/login` → demo masuk tetap di
  `/lofi`, semua gambar termuat.

---

## 2026-10-20 (2) — Hi-fi React (`hifi/`): aplikasi baru dengan tata letak lo-fi, gaya modern

Atas permintaan "hi-fi dibangun dengan React, bukan hanya HTML, mock data jangan
lupa, tata letak sama dengan lo-fi, client sudah oke tapi style harus lebih
modern". Lokasi dan gaya dikonfirmasi dulu karena bentrok dengan prd.md
Decision #18/#20 (src/ tetap lo-fi): **app baru di folder terpisah**, **palet
logo v3.1**. `src/` dan `full_design*/` tidak disentuh. Lihat Decision Log #21.

- `hifi/` = salinan `src/` + `public/` + Vite sendiri (`package.json`
  `shema-hifi`, `npm ci` di dalam `hifi/`). **Seluruh halaman, rute, context,
  `mockData.js`, dan logika sama persis** dengan lo-fi — hanya tampilan yang
  diganti. Preview: entri `hifi-dev` di `.claude/launch.json` (port 9800).
- **Token tema** (`hifi/src/index.css`): nama token lama (`ink`, `brand`, `good`,
  `warn`, `tier-*`) dipetakan ulang ke palet logo (netral dingin navy, biru
  logo, hijau, oranye), plus `lead` (ungu) dan `info` (teal). Font Plus Jakarta
  Sans, sudut lebih bulat, bayangan bernuansa navy. Karena token yang dipakai
  halaman tetap, semua halaman dan panel ikut berganti rupa tanpa diubah
  susunannya.
- **Komponen dasar**: `Card` (bayangan lembut), `SectionTitle` (penanda biru),
  `Badge`, `Avatar` (gradien dari warna logo), `IconTile` baru.
- **Shell**: sidebar putih + pita warna logo + indikator menu aktif; bar atas
  dan bar bawah mobile berlapis blur dengan pil aktif dan label pendek
  ("CG", "Firman"); transisi halaman halus.
- **Home**: header jadi hero gradien (matahari terbit + siluet gereja + pita),
  tombol lonceng/streak/keluar translusen; **grid ikon bergradien** satu warna
  per fungsi; kartu Faithful Journey diberi rona per perjalanan.
- Tombol utama (`bg-brand-500`) bergradien + bayangan biru, kolom isian dengan
  cincin fokus biru, Login/Register berlatar gradien lembut, BottomSheet lebih
  bulat dengan latar blur, judul halaman lebih tegas.
- Diverifikasi di browser (desktop + mobile 375px): Login, Home Anggota & Ketua
  Komsel, Program CG, Temu Firman, Profil, Panel Ketua Komsel. Build bersih,
  lint 2 peringatan lama.
- Ditinjau kemudian (desktop): Home & Panel Super Admin (tab Data User), Panel
  Coach, Jadwal, Doa, Tentang, Pengaturan — semua memakai token baru dengan
  benar, tanpa perubahan kode tambahan. Catatan: tangkapan layar yang diambil
  tepat setelah berpindah halaman tampak pudar karena animasi masuk halaman
  (320 ms) belum selesai di panel preview; opasitas akhirnya 1.

---

## 2026-10-20 (2) — Hi-fi v3.2: tampilan aplikasi mobile native (target React Native)

Permintaan: hi-fi dibuat lebih rapi dan benar-benar terasa seperti aplikasi
mobile karena akan dibangun dengan React Native. Hanya `full_design_v3/` dan
`tools/hifi-v3/` yang berubah. Keputusan: prd.md Decision Log #21.

- **Bingkai ponsel**: tiap layar dirender di perangkat 390×844 (status bar,
  dynamic island, home indicator); sidebar web dihapus. Di ponsel sungguhan
  tampil penuh layar dengan safe-area.
- **Tab bar 5 menu** (konvensi iOS/Android/React Navigation): Anggota =
  Home · Care Group · Firman · Presensi · Profil; Leader/Super Admin/Coach =
  Home · Care Group · Firman · Admin · Profil. Jadwal, Doa, Presensi (non-anggota)
  dibuka dari ikon Home sebagai layar tumpukan dengan tombol kembali.
- **Pola native**: large title menggantikan banner gradasi di halaman dalam;
  app bar "‹ Kembali" di Pengaturan, Tentang, Jadwal, Doa; header Home penuh
  sampai tepi atas dengan status bar putih; tab panel admin menjadi chip
  geser; Faithful Journey menjadi carousel geser; bottom sheet muncul di dalam
  layar ponsel; isi sheet berupa grup lembut (bukan kartu bertumpuk).
- **Ergonomi**: target sentuh ≥ 44pt, tombol 48pt, input 16px (tidak memicu
  zoom iOS), tanpa efek hover; umpan balik tekan (scale) pada kartu/ikon.
  Animasi fade per kartu dihapus — hanya transisi masuk layar.

---

## 2026-10-20 — Hi-fi v3.1: `full_design_v3/` disamakan dengan lo-fi `src/`, warna dari logo

Atas permintaan "prototype user sudah oke, sekarang buatkan yang high fidelity
(update sesuai lo-fi yang sudah dibuat), warna pakai warna logo, balance tapi
tetap rapi dan clean". Hanya `full_design_v3/` yang diubah (dan folder alat
baru `tools/hifi-v3/`); `src/` dan `full_design/` (v1/v2) tidak disentuh.
Keputusan desain: prd.md Decision Log #20.

- **Isi = lo-fi.** Semua halaman dibuat ulang dari kode & data `src/` (via
  `tools/hifi-v3/build.sh`), jadi angka streak, tingkat Faithful Journey,
  rekap pelayanan, statistik Leader/Coach, notifikasi, dan urutan
  kartu sama dengan aplikasi. Perbedaan lama yang dihapus: banner di Home,
  Faithful Journey di Profil, tangga yang disederhanakan, 6 tab Leader dengan
  kartu "permintaan masuk" (kini 8 tab + formulir Permintaan Pindah CG),
  ukuran font 1.12/1.25 (kini 0.9/1/1.15/1.3).
- **Halaman baru/ditambah:** `design-system.html` (palet logo, aturan 60/30/10,
  komponen, tipografi), `program-cg-leader.html` (Program CG dengan
  kehadiran bisa diedit), `program-cg-info.html` (Program CG tanpa CG sendiri
  — Super Admin/Coach/akun baru), `index.html` disusun ulang sebagai hub.
- **Warna dari logo (60/30/10).** Netral putih-kebiruan + navy (warna tulisan
  SHEMA) mendominasi; sembilan warna logo diambil dengan color-picker lalu
  diturunkan sedikit saturasinya. Tiap warna satu fungsi tetap: biru = aksi &
  Care Group, hijau = Temu Firman/sukses, oranye = streak/notifikasi/Presensi,
  merah = Pelayanan/Berbuah, ungu = kepemimpinan (Leader/Admin/Coach), teal =
  jadwal & informasi. Header Home/hero: gradasi navy→biru + cahaya oranye +
  siluet + pita kuning→hijau→teal→biru (meniru panah logo). Faithful Journey:
  satu warna per perjalanan (hijau/biru/oranye/merah). Avatar diwarnai dari
  kelima warna logo. Terracotta/cokelat tua lama dibuang seluruhnya.
- **Interaksi statis:** tab (bisa dibuka lewat `#hash`), bottom sheet, filter
  Jadwal, "Doakan", tampil/sembunyi formulir, ukuran font Pengaturan
  (tersimpan), hitung-naik angka.
- **Mobile:** bar bawah padat (7–8 menu) memakai label pendek ("CG", "Firman");
  tidak ada scroll horizontal di 375px.
- **Alat:** `tools/hifi-v3/` (`build.sh` + generator `.mjs`) — menghasilkan
  ulang semua `.html` di `full_design_v3/` dari `src/`.
- Diverifikasi di browser: 22 halaman, tidak ada tautan/jangkar/id ganda yang
  rusak, ikon Lucide terbaca, tidak ada error konsol, angka cocok dengan
  perhitungan lo-fi.

---

## 2026-10-08 (2) — Revisi sub menu dibangun di aplikasi (`src/`), tetap lo-fi

Atas permintaan "update dulu lo-fi-nya berdasarkan dokumen tadi, belum mau
full design": 13 butir dari PPTX revisi sub menu diterapkan ke aplikasi yang
sebenarnya (yang di-deploy), memakai gaya lo-fi yang sudah ada. Mockup
`full_design*/` tidak dipakai/diubah. Bentrokan dengan keputusan lama dan
asumsinya: prd.md Decision Log #19, §5.12.

- **Temu Firman**: `ProgramBacaAlkitab.jsx` → `TemuFirman.jsx`; route
  `/temu-firman` (`/baca-alkitab` mengarah ke sana); nav "Temu Firman". Ayat
  (`verseText` baru pada data renungan) dan renungan hari ini tampil langsung
  di halaman, ditandai selesai setelah bagian akhir teks terlihat
  (IntersectionObserver). Kartu "Saat Teduh" di Home diganti `TemuFirmanCard`,
  ditaruh sebelum info Care Group.
- **Faithful Journey** (`components/FaithfulJourney.jsx`,
  `useJourneyProgress.js`, gambar `public/journey/*.svg`): menggantikan
  `TierStatusCard`/`TierLadderCard` di Temu Firman dan Pertumbuhanku; juga di
  Home. Berbuah = tahap peran menuju Leader. Ketuk kartu → bottom sheet
  penjelasan + tangga.
- **Header Home** (`components/HomeHeader.jsx`): sapaan kiri atas; lonceng
  notifikasi (diturunkan dari data per peran), streak kehadiran dengan logo akar
  (`components/icons.jsx`), ikon keluar dengan konfirmasi. Home Super Admin dan
  Coach ikut memakainya (Coach sebelumnya jatuh ke tampilan "belum punya CG").
- **Grid ikon** (`components/ShortcutGrid.jsx`) di Home; **Program CG** tidak
  lagi tab melainkan ikon → bottom sheet (`BottomSheet` dapat prop `size`).
  **Jobdesk Peran** jadi bagian sendiri + **Pengurus CG** (diedit Leader di
  tab Profil CG, `setPengurusJobdesk`).
- **Q&A** di bawah Contact Us (`components/QASection.jsx`).
- **Pengaturan** (`pages/Pengaturan.jsx`, ikon di Profil): ubah profil, kode
  sandi, ukuran font (`fontScale` → `font-size` akar, tersimpan). Akun diubah
  lewat `userOverrides` sehingga akun demo pun bisa berubah. `Card` kini
  meneruskan props tambahan (mis. `id`).
- **Presensi**: bidang pelayanan baru dikelompokkan (`presensiPelayananGroups`);
  seed presensi diganti ke bidang baru + ditambah agar rekap bermakna.
- **Pindah CG**: Leader → "Teruskan ke Admin" (`requestMemberTransfer`),
  Super Admin → Pindahkan/Tolak (`resolveTransferRequest`). **Perbaikan
  terkait**: `moveMember` kini ikut memindahkan akun login anggota (dulu
  akunnya tetap menunjuk CG lama).
- **Rekap Pelayanan** (tab baru Super Admin + ringkasan di Home;
  `utils/pelayanan.js`).
- **Perbaikan sampingan**: tombol akun demo di Login memakai sandi akun saat
  ini (sebelumnya `demo123` tetap, gagal setelah sandi diubah).

Diuji di browser: Home, Program CG → Jobdesk, Temu Firman (redirect lama),
alur pindah CG Leader → Admin (anggota dan akunnya pindah), Rekap Pelayanan,
ubah profil/kode sandi (sandi salah ditolak)/ukuran font, notifikasi, dan
keluar (data tetap tersimpan). Build dan lint bersih (2 peringatan lama).

---

## 2026-10-08 — Desain versi 3 (`full_design_v3/`) dari PPTX revisi sub menu

Dari berkas "Revisi penempatan susunan sub menu di beranda Aplikasi" (5
slide + 1 gambar referensi beranda aplikasi lain). Dibangun di folder
**terpisah** `full_design_v3/` atas permintaan "jangan bercampur dengan versi
lama": `full_design/` (v1/v2) dan `src/` tidak disentuh. Statis, tidak
terhubung ke aplikasi React. Bentrokan dengan PRD dicatat di prd.md Decision
Log #19 dan §5.12 (🚧 — belum ada di aplikasi).

18 halaman + `index.html` (peta 13 butir revisi → halaman, plus daftar hal yang
perlu dikonfirmasi). Ringkas:

- **Home**: header gradien dengan ilustrasi siluet gereja; sapaan kiri atas;
  kanan atas lonceng, streak komsel berlogo akar, dan ikon keluar (konfirmasi
  "data tetap tersimpan"); kartu **Temu Firman** melayang tepat di bawah header
  (sebelum info Care Group); grid ikon bulat bergradien; strip **Faithful
  Journey**; banner pengumuman; **Q&A** di bawah Contact Us.
- **Temu Firman** menggantikan Baca Alkitab + Saat Teduh: ayat dan renungan
  di paling atas; Faithful Journey dengan ilustrasi SVG buatan sendiri
  (`assets/journey-*.svg`) + tabel Indonesia/English/Kesan dari slide.
- **Program CG**: tab diganti grid ikon, penjelasan lengkap muncul di bottom
  sheet; **Jobdesk Peran** ditambah Pengurus CG (diedit Leader).
- **Presensi**: pilihan pelayanan baru (chip, 3 kelompok).
- **Profil → Pengaturan**: ubah profil, kode sandi, ukuran font (**berfungsi**:
  tersimpan di `localStorage`, berlaku di semua halaman).
- **Leader**: permintaan pindah CG → "Teruskan ke Admin"; editor Jobdesk
  Pengurus CG di tab Profil CG. **Super Admin**: tab baru **Rekap Pelayanan**
  (contoh Usher 3 anggota, bisa dibuka per bidang) + permintaan pindah dari
  Leader. Notifikasi (lonceng) per peran.
- Preview lokal: entri `full-design-v3-static` di `.claude/launch.json`
  (port 9700).

Diverifikasi di browser: seluruh ikon dan gambar ter-render di 19 halaman,
tidak ada tautan lokal yang putus, ukuran font tersimpan, tampilan mobile.
Catatan: animasi *scroll-reveal* tertahan saat panel preview sedang tidak
terlihat (timer di-throttle browser) — bukan bug halaman.

---

## 2026-09-09 (2) — Hi-fi pass v2: hero imagery, bento layouts, real motion

User reviewed the first `full_design/` pass and pushed back: it was still
recolored lo-fi — cards and lists with a nicer palette, but the same flat
structure, no real imagery, and no motion beyond a color-change hover. Asked
for a full redo across all three axes at once (layout/depth, real imagery,
motion), with creative direction left to me.

Rebuilt `assets/styles.css` and regenerated all 17 pages (same one-off Node
script approach as v1, not committed) with:

- **Hero cover photos** on every page (`.hero-cover`) — a full-bleed
  contextual photo (via `picsum.photos`, seeded per page so it's stable
  across reloads) with a gradient scrim, page title overlaid in white, and
  an **overlapping floating card** (`.hero-float`, negative-margin overlap)
  carrying the page's key stat or CTA — replacing the old plain-text
  "date + h1" header repeated identically on every screen.
- **Asymmetric bento grids** (`.bento`, 6-column with `.b-2/.b-3/.b-4` span
  helpers) on every Home page and the Ketua Komsel/Coach panel headers —
  mixing a wide journey-stepper tile, dark/brand-tinted stat tiles, and a
  photo-backed "next meeting" tile in one row, instead of uniform stacked
  cards.
- **Real photography throughout**: announcement thumbnails, renungan list
  thumbnails (and the bottom-sheet detail image), "Kegiatan CG Terbaru"
  gallery, CG directory thumbnails, Coach's CG-binaan cards — all real
  `picsum.photos` images now, not gray placeholder tiles (the lo-fi app's
  actual placeholder-tile pattern was intentional there; here it's
  explicitly a mockup convention being upgraded per this request).
- **Avatar stacks** (`.avatar-stack`, overlapping squircles + "+N" tile) for
  "who's in this CG" at a glance on the Program CG hero.
- **Real motion**, all in `assets/app.js`: scroll-triggered reveal
  (IntersectionObserver, staggered by document order) on every card/section;
  a `requestAnimationFrame`-throttled parallax on hero photos; a spotlight
  border that tracks the cursor on `.spotlight` cards; count-up number
  animation on every stat (streak, attendance %, totals); and a ripple
  effect on button press.

**Verification note**: while testing, programmatically scrolling via JS and
then immediately screenshotting produced a ghosted "duplicate sidebar with a
blank gap" artifact on desktop. Cross-checked with `document.elementFromPoint`
at the exact pixel coordinates the screenshot showed as wrong — the DOM was
correct at every point (single sidebar, right position). Reproduced only via
programmatic scroll + instant screenshot, never on a fresh unscrolled load,
and never on mobile (no sticky sidebar there). Concluded it's a compositing
race in the automated screenshot tool between `position: sticky` and the
scroll event, not a real defect — but hardened the parallax handler with
`requestAnimationFrame` throttling regardless, since an unthrottled
scroll-linked transform is worth fixing on its own merits.

---

## 2026-09-09 — Hi-fi design exploration (`full_design/`)

User asked (via `/design-craft-toolkit:redesign-skill`) for a high-fidelity
visual redesign of everything built so far, delivered as a **separate**
folder rather than changes to the shipped app — see prd.md Decision Log #18
for why this doesn't contradict the app's own documented lo-fi direction.

Added `full_design/` at the project root: 18 static, dependency-free HTML
pages (no React, no build step — open directly or serve statically) covering
every screen/role already shipped in `src/`: Login, Register, Member Home
(+ no-CG state), Program CG (all 5 tabs), Baca Alkitab Harian (incl. the
bottom-sheet detail), Presensi Pelayanan, Profil, Tentang & Ajukan
Pelayanan, Jadwal, Doa, Leader Home + full 8-tab Ketua Komsel panel, Super
Admin Home + full 7-tab panel, and Coach Home + full 3-tab panel — plus an
`index.html` hub linking all of them with a palette/type reference.

Shared `full_design/assets/styles.css` defines the hi-fi design system:
Fraunces (display serif) + Plus Jakarta Sans (UI sans) replacing the
default stack; a deepened, warm-tinted terracotta + cream palette (still one
accent, per the lo-fi build's original color decision) with real elevation
(tinted shadows, not flat borders); squircle avatars; a dark warm sidebar;
tab/stepper/ladder/badge components with hover, active, and focus states;
a subtle grain overlay; and a mesh-gradient auth screen. `assets/app.js`
handles tab-switching and bottom-sheet open/close with plain JS (no
framework). Content mirrors the real seed data (`mockData.js`) — same
names, dates, CGs — rather than lorem ipsum, so it reads as this app, not
a generic template.

Generated via a one-off Node script (not committed — the HTML output is the
deliverable) to keep ~18 pages' shared shell (sidebar/topbar/bottom-nav
markup) consistent; content was authored by hand per screen.

Also added a `full-design-static` entry to `.claude/launch.json` (serves
`full_design/` on port 9600 via `npx serve`) purely for local preview — it
does not affect the real app's `npm run dev` config.

**Bug caught and fixed during review**: `.app-shell` was `display:flex` with
the default row direction unconditionally; at mobile widths the sidebar
becomes `display:none` but `.topbar` remained a flex item, so it stretched
to full page height and sat beside `.main` instead of stacking above it.
Fixed by adding `flex-direction: column` to the same mobile media query
that hides the sidebar.

---

## 2026-09-08 (3) — Real Shema logo

User supplied the actual Shema logo artwork (people-holding-hands + cross +
arrow mark, "SHEMA / GKI Gejayan" wordmark). Saved to `public/logo-shema.png`
and swapped in everywhere the app previously used a placeholder (a plain
colored circle with a Lucide `Users` icon, plus separate "Shema" / "GKI
Gejayan" text): `AppShell.jsx`'s desktop sidebar header and mobile top bar,
and the hero area on `Login.jsx` and `Register.jsx`. The separate text
kicker/heading next to the placeholder icon was dropped at each of those
spots since the real logo already bakes in the wordmark. Also now the
favicon (`index.html`), replacing the old placeholder `favicon.svg`, which
was deleted as it's no longer referenced anywhere.

---

## 2026-09-08 (2) — Leader-panel corrections + new Coach role

Five corrections/additions to the same-day Leader batch below, plus an
entirely new `coach` role introduced from a third source slide ("C. Pilih
masuk sebagai Coach"). See prd.md Decision Log #16 for the full reasoning
and the judgment calls made without asking (each mirrors an existing pattern
rather than inventing a new one).

**Leader-panel fixes:**

1. **"Info CG" rebuilt as a CG profile description, not a post feed.**
   The previous build (`addCgInfo()`, a running list of title+body posts
   surfaced as a Home news card) was the wrong shape — the user clarified
   the concept should be "like editing the CG's profile description," a
   single overwritable field. Replaced with `setCgDescription()` and a
   **Profil CG** tab (`KetuaKomselPanel.jsx`) with one textarea + Save;
   the resulting `careGroup.description` now shows on the CG's own profile
   header in `Komsel.jsx`, not on Home — the Home card (`CgInfoCard`) and
   the per-CG `info` array it read from are both removed.
2. **Jadwal Komsel meetings can now be edited** (`updateMeeting()` in
   `AppContext.jsx`), but only while the meeting hasn't happened yet —
   `JadwalKomselTab` gates the "Edit" button on `isPastMeeting()`; past
   meetings show a "Sudah berlalu" badge instead.
3. **Birthdate added to Peserta Komsel** — the "Tambah Peserta" form gained
   an optional "Tanggal Lahir (BB-TT)" field (`addMemberToGroup()` now
   accepts `birthDate`), and the member detail expando now shows it via
   `formatBirthDate()` alongside phone/address/university.
4. **Attendance gained an optional absence note** — `setAttendanceNote()`
   writes to a new `meeting.attendanceNotes` map (`memberId` → free text),
   kept separate from the `attendance` boolean map so toggling presence
   never erases a previously-recorded reason. Shown as an inline text input
   under any "Tidak hadir" row in both `KetuaKomselPanel.jsx` and
   `Komsel.jsx`'s Kehadiran tabs (read-only text once the 14-day edit
   window has passed).
5. **Kehadiran gained a per-member filter** — a dropdown above the meeting
   list narrows every visible meeting card down to just one person's row,
   in both Kehadiran tab implementations.

**New role: `coach`** — "head of Leader," oversees several Care Groups at
once without being a member of any of them:

- `roleLabels.coach = 'Coach'`; one demo account (`u_coach`, Pdt. Yohanes
  Setiawan) seeded overseeing `cg1` and `cg2`, `cg3` left unassigned to
  demonstrate the "Belum ditentukan" state.
- Each care group gained `coachId`/`coachName` (one Coach per CG, mirroring
  `leaderId`'s single-Leader shape). `setCareGroupCoach()` in `AppContext`;
  assigned via a new dropdown next to the existing Leader-reassignment one
  in `SuperAdminPanel.jsx`'s Komsel tab.
- Super Admin's "Buat User Baru" form (Data User tab) gained a "Coach" role
  option — no new account-creation flow needed.
- `AppShell.jsx`: Coach gets the same nav shape as Super Admin (full base
  nav + Jadwal + Doa + Admin entry); `Admin.jsx` routes `coach` to a new
  `CoachPanel`.
- **New `CoachPanel.jsx`** (`myCoachedGroups` derived in `AppContext` as
  `careGroups` filtered by `coachId === user.id`), three tabs: **CG Binaan**
  (list of assigned CGs, each expandable to a read-only full roster with
  role badges), **Jadwal Pembinaan** (create/list coaching-mentorship
  events — reuses the existing "Coaching" event category rather than a new
  one, so it shares the global `/jadwal` page with First/Second Coaching;
  flagged as a caveat in prd.md §9), **Statistik** (per-CG attendance %
  breakdown plus the same three-tier-ladder coverage summary as Ketua
  Komsel's Statistik tab, but combined across every assigned CG's members
  at once rather than per-CG).

---

## 2026-09-08 — Leader (Ketua Komsel) feature batch: promotion, attendance lock, CG info, statistics

Seven related requests, all scoped to the Leader/Ketua Komsel experience (see
prd.md Decision Log #15 for the two clarifying questions this raised and how
they were resolved before building):

1. **Home reminder card for unfilled attendance** (`AttendanceReminderCard`
   in `Home.jsx`, admin role only) — surfaces the most recent past meeting
   that's still editable (see #2) and not yet fully marked for every member,
   with a direct link to the Kehadiran tab. "Not yet fully marked" is
   detected honestly from existing data: `toggleAttendance` only ever adds/
   flips a member's key, never removes it, so `Object.keys(attendance).length
   < member count` reliably means "Leader hasn't touched every row yet."
2. **14-day attendance edit lock** (`isAttendanceLocked` /
   `attendanceEditDeadline`, `utils/date.js`) — a meeting's attendance can no
   longer be toggled once 14 days have passed since its date. Applied to both
   places attendance is editable: `KetuaKomselPanel.jsx`'s Kehadiran tab and
   `Komsel.jsx`'s (used when a leader/super_admin views their CG via the
   member-facing Program CG page). Locked meetings show a "Terkunci" badge
   and the deadline date instead of clickable rows.
3. **Doa removed from the Leader's nav specifically** (`AppShell.jsx`) —
   Super Admin still sees Doa; only the `admin` role's nav drops it. Jadwal
   stays for both staff roles, unchanged.
4. **Member status promotion — Pengurus CG → Calon Leader → Kandidat
   Leader** (`nextPromotionRole()` in `mockData.js`, `promoteMember()` in
   `AppContext.jsx`, UI in `KetuaKomselPanel.jsx`'s Peserta Komsel tab).
   Enforced strictly one stage at a time (a member must currently hold the
   immediately-preceding stage). Reaching **Kandidat Leader grants real
   Ketua Komsel access to the same Care Group** — not just a badge: if the
   member already has a login account it's upgraded to `admin` in place; if
   not, a new one is created on the spot (needs a phone number already on
   file) with a generated password shown once to the Leader, the same
   "shown once" pattern Super Admin's user creation already uses. This means
   a Care Group can now have more than one active Ketua Komsel account at
   once (a co-leader) — a real architecture change, confirmed with the user
   before building (Decision Log #15) rather than assumed.
5. **Meeting description field** — `JadwalKomselTab`'s "Buat Jadwal
   Pertemuan Komsel" form gained an optional "Deskripsi Acara" textarea
   (`addMeetingToGroup` now accepts/stores `description`), shown wherever a
   meeting card is rendered (Jadwal Komsel list, both Kehadiran tabs).
6. **CG-only info posts** — new `addCgInfo()` + new "Info CG" tab in
   `KetuaKomselPanel.jsx`: Leader writes a title + body, visible only to
   their own CG's members via a new "Info dari Komsel Kamu" card on Home
   (`CgInfoCard`), distinct from the church-wide Pengumuman feed.
7. **"Statistik Kesehatan CG" tab** (`StatistikTab` in
   `KetuaKomselPanel.jsx`) — average meeting-attendance %, plus a tier-
   coverage breakdown ("X dari Y anggota sudah mencapai minimal satu
   tingkat") for all three growth ladders: Bertumbuh (CG attendance) and
   Beranting (invitations) are computed honestly for **every** member since
   both data sources are keyed by `memberId`, not login account; Berakar
   (daily Baca Alkitab) is scoped to only members who have a linked login
   account (with an explicit caption saying so), since that data is
   necessarily personal-account-based and most roster members don't have
   one — no fabricated numbers to paper over the gap.

**Incidental bug fix**: `shiftDate()` (`utils/date.js`) built its return
value with `.toISOString()`, which converts through UTC — in any timezone
ahead of UTC (this app's own intended locale, Asia/Jakarta, is UTC+7) that
silently shifts the calendar day back by one. Every existing caller only
used it for internal same-convention comparisons (a Set of shifted dates
checked against other shifted dates), where a consistent off-by-one happens
to cancel out invisibly — but item #2's "batas edit sampai {date}" is the
first place a `shiftDate()` result is shown directly to a user, and it was
displaying the wrong day (e.g. "16 Jul + 14" showed as 29 Jul instead of 30
Jul). Fixed to build the date string from local date parts instead.

---

## 2026-09-04 — Approval-based registration + Super Admin user management

Three related requests, all reshaping how accounts get into the system:

1. **Demo `jemaat` accounts trimmed to 1.** Removed the "already member"
   (Dinda Ayu) and "newcomer" (Gilbert Prakoso) demo logins — they remain as
   plain CG member records in `cg1`, just without login credentials. Login
   demo list is now Calvin Tanto (Anggota), Andra Wijaya (Ketua Komsel),
   Pdt. Budi Santoso (Super Admin).
2. **Reversed: "member ≠ joined a CG" no longer holds.** Every path that
   creates an account now requires a Care Group at creation time — see
   prd.md Decision Log #12. This directly follows from #3 below.
3. **New Super Admin capabilities** (`SuperAdminPanel.jsx`):
   - **Peserta tab regrouped by Care Group** — was a flat list with the CG
     name written under each row; now one Card per CG with its own member
     list, plus a "Tambah Peserta ke Care Group" form (name/phone/address/
     university + CG picker) so Super Admin can insert a plain roster entry
     into any CG, not just move existing ones (moveMember already existed).
   - **New "Data User" tab**: full list of every login account (name,
     phone, role, CG if applicable); a "Buat User Baru" form that creates a
     fully active account with an auto-generated password, shown once after
     creation; and a "Pendaftar Baru" section listing pending
     self-registrations with a Care Group picker + Setujui/Tolak per entry —
     approving generates a password (shown once) and simultaneously creates
     the user account *and* adds them as a CG member in one step.

Data/context: `pendingRegistrationSeed` (2 demo entries); `AppContext` gained
`pendingRegistrations`, `createUser()`, `approvePendingRegistration()`,
`rejectPendingRegistration()`, and now exposes `allUsers`. `registerUser()`
no longer takes a password or creates an active account — it only queues a
pending entry; `Register.jsx` dropped its password field and now shows a
"menunggu persetujuan admin" confirmation instead of navigating to Home.
`createUser()` refuses to create a `jemaat` account without a `careGroupId`.

Verified live: registered a new pending entry (no auto-login, correct
confirmation copy); as Super Admin, approved a seeded pending registration
into "Kasih Setia" — generated password shown, user count went 3→4, and the
new member appeared under that CG in the grouped Peserta view.

## 2026-09-03 — Longer renungan, Home info section, Shema rebrand, Kehadiran pagination + Leader tag

Five separate requests landed together:

1. **Realistic, longer renungan content**: all 3 seeded renungan now have
   4-paragraph, real-length devotional text (`text` changed from a single
   string to a paragraph array; detail view renders each as its own `<p>`).
   Also fixed a real disconnect the user flagged: Home's "Renungan Minggu
   Ini" card was pulling from the unrelated Program CG weekly `materi` data,
   so completing today's Saat Teduh never showed up there. Replaced it with
   a new `SaatTeduhCard` that reads the actual Daily Shema state
   (`renunganList`/`bibleReadingCheckins`) and links to `/baca-alkitab` —
   added to both the main member Home and the no-group welcome view, since
   Baca Alkitab doesn't require Care Group membership.
2. **New Home section** (`ChurchInfoSection`, member view only): "Warta
   Jemaat" (honestly labeled "Segera hadir" — no fake link, since no real
   destination exists yet), "Contact Us" (the member's own CG leader as a
   real `tel:` link, plus static `churchContacts` seed data), and "Kegiatan
   CG Terbaru" (a placeholder photo gallery from each care group's new
   `activityPhotos` field).
3. **App rebrand: "Care Group" → "SHEMA"** as the app's own identity/kicker
   label — `AppShell.jsx` (sidebar + mobile top bar), `Login.jsx`,
   `Register.jsx`, `Profil.jsx` footer, and the `<title>` in `index.html`.
   Deliberately scoped to app-branding text only — every legitimate use of
   "Care Group" as the small-group feature's own name (Program CG, "Care
   Group Kasih Setia", stat labels, etc.) is untouched.
4. **Kehadiran (attendance) lazy-loads**: shows the 2 most recent meetings
   by default with a "Tampilkan lebih banyak" button to reveal the rest,
   in both `Komsel.jsx` and the Ketua Komsel panel.
5. **Leader tag in Kehadiran**: each meeting's member list now shows a
   "Leader" badge next to that member's name, in both places above.

**Superseding an earlier decision (flagged, not silent):** implementing #4
surfaced a conflict with the earlier "Kehadiran shows only last 7 days"
rule — with a 7-day hard cutoff, cg1 only ever has ≤2 meetings in view, so
"load more" would almost never have anything to reveal. Removed the
`isWithinLastWeek` filter entirely in favor of pagination doing the same
job over full history (see prd.md Decision Log #10). Verified live: cg1's
4 meetings now show 2 initially, "Tampilkan lebih banyak" reveals all 4.

## 2026-09-03 — Baca Alkitab: detail-gated "Saat Teduh", one comment per person, image placeholder

- `ProgramBacaAlkitab.jsx` restructured from inline full-content cards into a
  summary-list → detail-sheet pattern (reusing `BottomSheet.jsx`, same
  component introduced for Pengumuman):
  - The main list now shows only title, verse, like/comment counts, and a
    "Selesai" badge if already checked in that day — no audio button, no
    full text, no interactive controls.
  - Tapping a renungan opens the detail sheet: image placeholder, full
    text, Penuntun Doa, the audio "Dengarkan" toggle (**now lives only
    here**, per instruction), like/comment/share, and — for today's
    renungan — the "Tandai Selesai Saat Teduh" action.
- **Saat Teduh is now gated on actually reading it**: "Tandai Selesai" stays
  disabled ("Baca sampai selesai untuk menandai", lock icon) until the
  member scrolls the detail sheet to the bottom. Short content that doesn't
  need scrolling is auto-unlocked on open. Verified live: scrolled a tall
  renungan to the bottom, button unlocked, marked done, total/tier stats
  updated and the list row picked up a "Selesai" badge.
- **Comments limited to one per person per renungan**: `addRenunganComment`
  now records `userId` and silently no-ops if that user already has a
  comment there; the UI replaces the comment form with "Kamu sudah memberi
  komentar di renungan ini." once used. Verified live.
- Data: added an `image: { caption }` placeholder to each seeded renungan
  (no real photo asset, consistent with the Pengumuman gallery's approach)
  and `userId` to the existing seeded comment (`null`, since its author
  isn't a demo login account).
- `BottomSheet.jsx`: added `onScroll` and `contentRef` passthrough props so
  callers can detect scroll position inside the sheet — needed for the
  Saat Teduh gate, reusable for any future "must read to the end" pattern.

## 2026-09-03 — Clickable Pengumuman with a bottom-sheet gallery

- New `BottomSheet.jsx` component: bottom-anchored modal (backdrop + sliding
  panel, drag handle, close button, Escape-to-close, click-backdrop-to-close).
- `Home.jsx`: extracted the 3 duplicated inline "Pengumuman" list blocks
  (member view, no-group welcome view, Super Admin view) into one shared
  `AnnouncementsCard` component. Each announcement is now a button that opens
  the bottom sheet with its full date, body, and photos.
- Photos render as a horizontally scrollable gallery with snap points and a
  page counter ("1/3") when there's more than one; a single photo shows
  without a counter; zero photos shows no gallery section at all — all
  driven by each announcement's new `images` array.
- Data: added `images: [{ id, caption }]` to each seeded announcement (0, 1,
  and 3 images respectively, to demonstrate all three states). No real photo
  assets exist in this mockup — each image is a placeholder tile (icon +
  caption), consistent with the lo-fi/wireframe direction rather than
  fabricating fake church photos.

## 2026-09-03 — Presensi Pelayanan: editable date on check-in

- `PresensiPelayanan.jsx`: added a required "Tanggal" field to the check-in
  form (defaults to today, capped at today — can't log service that hasn't
  happened yet), so a member can back-log a check-in for a past date instead
  of it always being forced to today.
- `AppContext.checkInPelayanan()`: now accepts an optional `date`, falling
  back to `TODAY` if omitted.
- Section heading changed from "Hadir Melayani Hari Ini" to "Hadir
  Melayani" since the date is no longer implicitly "today".

## 2026-09-03 — Profil: read-only Shema Growth, plain training list, "full info" eye toggle

- `Profil.jsx` → `GrowthSection`: removed the self-edit date input. Each
  milestone now shows either "Selesai {date}" (if a completion date exists)
  or "Berikutnya {date}" pulled from the next matching upcoming event, or
  "Belum ada jadwal" if none is scheduled — purely informational, per
  explicit instruction ("cuman ada informasi... upcoming date").
- `Profil.jsx` → `OtherTrainingSection`: removed the add-form and per-item
  delete button; now a plain read-only list ("cuman list aja... sekedar
  informasi saja").
- `Profil.jsx`: added an eye-icon toggle in the header that reveals a new
  "Informasi Lengkap" card (name, phone, role, Care Group, address,
  university, birth date — every field the app actually holds on the
  member) with a closing note to contact admin/Ketua Komsel for changes,
  rather than editing in-app.
- Data: added `milestoneId` to the relevant events in `eventsSeed` (First/
  Second/Third Coaching, CG Leader/Coach Training) so each Shema Growth
  milestone can look up its own next occurrence; added the two previously
  missing event types (Third Coaching, Training Coach) so every milestone
  has a real upcoming date instead of a fallback.
- `utils/date.js`: added `formatBirthDate()`.
- Net effect: Profil is now presentation-only for member data — no
  self-service edit forms remain on the page (see prd.md Decision Log #9).

## 2026-09-03 — Hide Doa/Jadwal from member nav; add PRD + changelog process

- `AppShell.jsx`: `jemaat` nav no longer shows Jadwal or Doa (staff roles
  unaffected). Routes/pages untouched — this is a nav-visibility change only.
- `Home.jsx`: staff-only Home shortcuts to Jadwal ("Lihat jadwal" action) and
  Doa (tile) now gated the same way; `jemaat` sees "Baca Alkitab" in the tile
  grid instead of "Pokok Doa".
- Established `prd.md` (living requirements doc, backfilled) and this file as
  standing project practice going forward.

## 2026-09-03 — Program Shema Care Group rebuild ("Sub Menu 3")

- `Komsel.jsx` rebuilt with 5 tabs: Info Umum, Anggota, Kehadiran,
  Pertumbuhanku, Materi.
- Info Umum: CG definition, capacity/naming rules (KKNN code format),
  join steps, role jobdesks, directory of all CGs with capacity-status
  badges. Also used standalone (no tabs) for Super Admin / anyone without a
  group.
- Group header enriched: quote/motto, code, leader + pengurus count,
  capacity badge, average-attendance badge (3-tier color).
- Anggota tab: added "Ulang Tahun Terdekat" (next-30-days birthdays).
- New Pertumbuhanku tab: Status Pertumbuhan (attendance tier ladder),
  Beranting (self-reported invite log + its own tier ladder, with an
  add-invite form), Peningkatan Peran (read-only role stepper).
- Data: added `code`, `quote`, member `birthDate` to `careGroupsSeed`;
  added `cgGeneralInfo`, `cgRoleJobdesk`, `CG_MIN_MEMBERS`/`CG_MAX_MEMBERS`,
  `cgGrowthTiers`, `invitationTiers`, `roleProgressionStages`,
  `cgRoleToStageId`, `invitationSeed`, `tierColorToBadge`.
- Refactored tier math into a generic `computeTierStats()`
  (`src/utils/tiers.js`) and shared `TierStatusCard`/`TierLadderCard`
  components (`src/components/TierProgress.jsx`); `readingTiers` (Baca
  Alkitab) now reuses the same engine instead of duplicating it.
- Added `daysUntilBirthday()` to `utils/date.js`.
- Fixed a real bug: `renunganLikedIds` existed in `AppContext` state but was
  never exposed on the provider's value, crashing `/baca-alkitab` on render.

## 2026-09-03 — Program Baca Alkitab Harian + Profil "Shema Growth" ("Sub Menu 1 & 2")

- New page `ProgramBacaAlkitab.jsx` (`/baca-alkitab`, in nav): daily
  renungan with audio-toggle affordance, Penuntun Doa, like/comment/share,
  one-per-day "Tandai Selesai Saat Teduh" self check-in, running total, and
  the 8-tier achievement ladder (Mulai Berakar → Berakar Kokoh) on exact
  spec thresholds/colors.
- `Profil.jsx` extended: session-only photo upload/preview, **Shema
  Growth** (5 self-reported milestone dates), **Training Gerejawi Lainnya**
  (free-form add/remove list), **Presensi Pelayanan** summary card linking
  to `/presensi`.
- Data: `renunganHarianSeed`, `readingTiers`, `bibleReadingCheckinSeed`,
  `otherTrainingSeed`, `growthDatesSeed`, `growthMilestones` — all keyed by
  account id (not `memberId`), since reading/growth tracking must work for
  users not yet placed in a Care Group.
- `AppContext`: added `renunganList`/`renunganLikedIds` + like/comment
  actions, `bibleReadingCheckins` + `markSaatTeduhDone()`, `growthDates` +
  `setGrowthDate()`, `otherTrainings` + add/remove actions.

## 2026-09-03 — Phone-based login, self-registration, Presensi Pelayanan

- Login changed from username+password to **Nomor WA + password**
  (`Login.jsx`, `AppContext.login()`); demo quick-login buttons updated to
  match.
- New `Register.jsx` (`/register`, public route): minimal form (Nama
  Lengkap, Nomor WA, password) per explicit "hanya nomor WA yang
  diutamakan" instruction. New accounts start as `jemaat`, stage
  `newcomer`, no Care Group.
- New page `PresensiPelayanan.jsx` (`/presensi`, in nav): member
  self-check-in for ministry service (role + optional note), personal
  history list. Mirrored read-only tab added to the Ketua Komsel panel.
- `Home.jsx`, `Komsel.jsx` given explicit "no Care Group yet" fallback
  states so newly registered members don't hit a crash.
- Login demo-account list now shows each account's journey-stage label
  alongside its role, so multiple `jemaat` demo accounts are distinguishable
  at a glance.

## 2026-09-03 — Ajukan Pelayanan (service applications) + admin inbox

- `Tentang.jsx` rebuilt: removed the Roadmap Program 2026–2028 section;
  added a selectable-role "Ajukan Pelayanan" form (Alasan & Motivasi,
  Kesibukan Saat Ini) gated on having reached "Member Care Group" stage,
  plus a personal submission-history list.
- New Pengajuan Pelayanan inbox tab in both the Ketua Komsel panel
  (scoped to that leader's group) and Super Admin panel (org-wide), each
  with a mark-reviewed toggle and an unread-count badge on the tab.
- Data: `pelayananRoles`, `serviceApplicationSeed`; `AppContext`:
  `serviceApplications` + `submitServiceApplication()` +
  `toggleApplicationReviewed()`.

## 2026-09-03 — Multi-role architecture (auth, admin panels, journey model)

- Introduced `admin` (Ketua Komsel) and `super_admin` roles alongside
  `jemaat`; added `AppContext` auth (`login`/`logout`, `authUser`),
  `ProtectedRoute`, and a `Login.jsx` page with demo quick-login buttons for
  all three roles.
- New `KetuaKomselPanel.jsx` (Peserta Komsel incl. address/university
  fields, Kehadiran, Jadwal Komsel, Jadwal Khusus) and `SuperAdminPanel.jsx`
  (Renungan, Komsel, Peserta, Event, Jadwal Coaching), both behind `/admin`.
- Data model expanded from a single Care Group to `careGroupsSeed` (multiple
  groups); added multi-group support to `AppContext`
  (`addMemberToGroup`, `addMeetingToGroup`, `addCareGroup`,
  `setCareGroupLeader`, `moveMember` for Super Admin cross-group transfers).
- Journey stage `active` relabeled "Aktif di Care Group" → **"Member Care
  Group"**, now gated by `MEMBERSHIP_ATTENDANCE_THRESHOLD` (4 past
  attendances) rather than just "currently attending."
- Home: added attendance-streak stat card and a locked/unlocked "Pelayanan"
  card driven by the membership threshold.
- `Kehadiran` (attendance) views changed to show only the **last 7 days**
  (`isWithinLastWeek()`), in both the member Komsel page and the Ketua
  Komsel panel.
- Added 2 new demo `jemaat` accounts (an established "member" and a
  "newcomer") to make the two membership states demoable, plus contact
  fields (phone/address/university) on all seeded members.

## 2026-09-03 — Initial lo-fi prototype

- Scaffolded with Vite + React + React Router + Tailwind v4; warm-neutral +
  terracotta OKLCH palette, responsive shell (`AppShell.jsx`: sidebar on
  desktop, bottom tabs + top bar on mobile).
- Built the first five pages against a single-Care-Group mock: `Home.jsx`,
  `Komsel.jsx` (Anggota/Kehadiran/Materi tabs), `Jadwal.jsx` (filterable
  event schedule), `Doa.jsx` (prayer wall with add + "Doakan" counter),
  `Profil.jsx`, `Tentang.jsx` (SDA role glossary + program roadmap).
- Seed data (`mockData.js`), shared UI primitives (`components/ui.jsx`:
  Card, Badge, Avatar, EmptyState, SectionTitle), `JourneyStepper.jsx`.
