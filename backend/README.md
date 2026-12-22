# Shema Backend — API Care Group GKI Gejayan

Backend REST API untuk aplikasi Shema (web hi-fi & mobile): **Node.js + Fastify 5 + MySQL + Prisma 6 + TypeScript + Zod**.

Folder ini terpisah dari dua aplikasi web (`src/`, `hifi/`) dan aplikasi mobile (`mobile/`). Semua aturan bisnis, RBAC, dan data jemaat ditegakkan di sini.

---

## 1. Arsitektur

Setiap modul adalah vertical slice dengan pemisahan lapisan yang jelas:

```
Request ─▶ routes (router) ─▶ controller ─▶ service (usecase / business logic) ─▶ repository ─▶ Prisma ─▶ MySQL
                                  │                  │
                                  │                  └─ domain rules murni (tanpa React/DB) + lib (password, JWT, error, clock)
                                  └─ validasi Zod + mapping HTTP (status code, envelope)
```

| Lapisan | Tanggung jawab | Tidak boleh berisi |
|---|---|---|
| **Routes** (`*.routes.ts`) | Definisi URL, method, `preHandler` (auth/RBAC), rate limit | Business logic, query Prisma |
| **Controllers** (`*.controller.ts`) | Parsing request (params/query/body) dengan Zod, panggil service, kirim respons | Business logic, akses DB |
| **Services** (`*.service.ts`) | Use case / aturan bisnis, transaksi, otorisasi resource (mis. hanya Leader CG-nya), orkestrasi repository | Query Prisma langsung (kecuali transaksi/komposisi kecil), parsing HTTP |
| **Repositories** (`*.repository.ts`) | Query Prisma murni (menerima `DbClient`, termasuk `TransactionClient`) | Aturan bisnis |
| **Domain** (`src/domain/`) | Fungsi murni: tanggal kalender, tier/rolling window, attendance streak/lock, promosi, journey, rekap pelayanan, validasi | Akses jaringan/DB |
| **Plugins** (`src/plugins/`) | `authenticate` / `requireRoles` (JWT + lookup user), error handler, audit hook | — |
| **Lib / Infra** (`src/lib/`, `src/infra/`) | Error classes, password (Argon2id), token (jose), clock bisnis, Prisma client, presenter DTO | — |
| **Presenters** (`*.presenter.ts`) | Membentuk DTO respons (mis. menyembunyikan kontak anggota dari jemaat lain, map attendance) | — |

### Struktur folder

```
backend/
├── prisma/
│   ├── schema.prisma           # 24 model + 3 enum (Role, JourneyStage, TransferStatus)
│   ├── migrations/             # migrasi SQL (Prisma Migrate)
│   └── seed.ts                 # seed data demo (port dari mockData frontend)
├── scripts/
│   └── smoke.ts                # uji integrasi end-to-end terhadap DB (destruktif)
├── tests/                      # unit test domain & validasi (Vitest)
├── src/
│   ├── app.ts                  # buildApp(): plugin, error handler, audit, routes
│   ├── server.ts               # entrypoint listen + graceful shutdown
│   ├── env.ts                  # validasi environment dengan Zod
│   ├── infra/prisma.ts         # PrismaClient singleton + tipe DbClient
│   ├── lib/                    # errors, zod parse, clock, password, tokens, schemas, presenters
│   ├── domain/                 # aturan bisnis murni (tanpa DB/HTTP)
│   ├── plugins/                # auth/RBAC, error handler, audit
│   ├── types/                  # augmentasi FastifyRequest.authUser
│   ├── routes/index.ts         # mount semua router di /api/v1
│   └── modules/
│       ├── auth/               # register, login, refresh, logout, me, change-password
│       ├── users/              # profil sendiri + manajemen user/pendaftar (Super Admin)
│       ├── care-groups/        # CG, anggota, pertemuan, kehadiran, promosi, statistik
│       ├── transfers/          # permintaan pindah CG (Leader → Super Admin)
│       ├── events/             # jadwal gereja
│       ├── renungan/           # Temu Firman: renungan, like, komentar, check-in
│       ├── materi/             # materi CG mingguan (Super Admin)
│       ├── announcements/      # pengumuman
│       ├── prayers/            # pokok doa (Coach & Super Admin)
│       ├── pelayanan/          # presensi pelayanan + rekap
│       ├── service-applications/ # Ajukan Pelayanan + tinjau
│       ├── me/                 # journey, growth, pelatihan, ajakan (invitations)
│       ├── meta/               # katalog referensi statis + tanggal bisnis
│       ├── sync/               # offline-first: POST /sync/push, GET /sync/pull (idempotency + cursor)
│       ├── uploads/            # upload gambar via multer + GET /uploads/:filename
│       └── health/             # /health, /health/ready
└── docker-compose.yml          # MySQL 8.4 lokal
```

---

## 2. Menjalankan

### Prasyarat
- Node.js ≥ 20 (dipakai Node 22)
- MySQL 8+ (via Docker Compose atau instalasi lokal)

### Langkah
```bash
cd backend
cp .env.example .env
# sesuaikan DATABASE_URL & JWT_SECRET

# Opsi A: MySQL via Docker
docker compose up -d

# Opsi B: MySQL lokal → buat database & user
# CREATE DATABASE shema_caregroup CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

npm install
npm run db:generate
npm run db:migrate        # atau: npx prisma migrate deploy
npm run db:seed           # data demo (semua sandi: demo123)
npm run dev               # http://localhost:3000
```

Produksi:
```bash
npm run build
npm run start
```

### Akun demo (hasil seed)
| Peran | Nama | Nomor WA | Sandi |
|---|---|---|---|
| Anggota (`jemaat`) | Calvin Tanto | `0812-1111-2222` | `demo123` |
| Ketua Komsel (`admin`) | Andra Wijaya | `0812-3456-7890` | `demo123` |
| Super Admin | Pdt. Budi Santoso | `0812-9999-0000` | `demo123` |
| Coach | Pdt. Yohanes Setiawan | `0812-8888-3333` | `demo123` |

> Nomor WA disimpan dalam format kanonik (`0812…`, tanpa spasi/tanda hubung). Login menerima `+62`, `62`, `0`, spasi, atau tanda hubung.

---

## 3. Environment (`src/env.ts`)

| Variabel | Default | Keterangan |
|---|---|---|
| `NODE_ENV` | `development` | `test` mematikan logger |
| `HOST` / `PORT` | `0.0.0.0` / `3000` | Alamat listen |
| `DATABASE_URL` | wajib | `mysql://user:pass@host:3306/db` |
| `JWT_SECRET` | wajib, ≥ 32 karakter | Kunci HS256 access token |
| `JWT_ISSUER` / `JWT_AUDIENCE` | `shema-api` / `shema-app` | Klaim JWT |
| `ACCESS_TOKEN_TTL_SECONDS` | `900` (15 mnt) | Umur access token |
| `REFRESH_TOKEN_TTL_DAYS` | `30` | Umur refresh token (disimpan sebagai hash SHA-256) |
| `LOGIN_MAX_FAILURES` / `LOGIN_LOCKOUT_SECONDS` | `5` / `60` | Lockout login per akun (server-side, persisten) |
| `APP_TODAY` | `2026-08-13` di contoh | Pin tanggal bisnis (lock kehadiran, tier, ulang tahun). Kosongkan untuk memakai tanggal real |
| `APP_TIMEZONE` | `Asia/Jakarta` | Zona tanggal saat `APP_TODAY` kosong |
| `CORS_ORIGIN` | `*` | Daftar origin dipisah koma, atau `*` |
| `LOG_LEVEL` | `info` | Level pino |
| `UPLOAD_DIR` | `uploads` | Folder lokal hasil upload multer (relatif terhadap working directory backend; gitignored) |
| `UPLOAD_MAX_FILE_SIZE_MB` | `5` | Batas ukuran tiap file upload (MB) |

---

## 4. Autentikasi & Otorisasi

- **Access token**: JWT HS256 berumur pendek (`Authorization: Bearer <token>`).
- **Refresh token**: string acak 384-bit opaque; server menyimpan hash SHA-256. **Rotasi** setiap refresh; token lama dicabut. Jika token yang sudah dicabut dipakai lagi → dianggap pencurian token dan **semua sesi user dicabut**.
- Password: **Argon2id** (19 MiB, 2 iterasi, 1 lane). Tidak ada plaintext di DB/log.
- Login: pesan error seragam `Nomor WA atau kata sandi salah.`, dummy verify untuk nomor tidak dikenal, throttle per akun (5× gagal → kunci 60 detik) + rate-limit per IP (`@fastify/rate-limit`).
- Role: `jemaat`, `admin`, `coach`, `super_admin`. Role dicek ulang dari DB setiap request (perubahan role/deaktivasi langsung berlaku).
- **RBAC dicek di server** (route guard `requireRoles`) **dan** otorisasi resource di service (mis. Leader hanya CG-nya; Coach hanya CG binaan; jemaat hanya data sendiri/CG-nya).
- Audit log: setiap mutasi terautentikasi dicatat (user, method, pola route, status, IP, user-agent) tanpa body/PII.
- Perubahan sandi mencabut semua refresh token (kecuali token yang dikirim di body, opsional).

### Matriks akses ringkas
| Endpoint | jemaat | admin | coach | super_admin |
|---|---|---|---|---|
| `POST /auth/register`, `/auth/login`, `/auth/refresh`, `GET /meta` | publik | publik | publik | publik |
| `/auth/me`, `/auth/change-password`, `/me/*`, `GET /renungan*`, `GET /materi`, `GET /announcements`, `GET /care-groups*` (scoped), `GET /events` (read-only), `/sync/*`, `/uploads*`, `GET /transfer-requests/me` | ✅ | ✅ | ✅ | ✅ |
| `POST/PATCH/DELETE /events` | ❌ | ✅ (hanya kategori `Acara Khusus`; edit milik sendiri) | ✅ (hanya `Coaching`; edit milik sendiri) | ✅ semua |
| `/prayers*` | ❌ | ❌ | ✅ | ✅ |
| `/care-groups/:id` manage, members, meetings, attendance, description, jobdesk | ❌ | ✅ CG sendiri | ❌ | ✅ semua |
| `POST /care-groups` (buat CG), assign leader/coach, move member | ❌ | ❌ | ❌ | ✅ |
| `/transfer-requests` create/list; `GET /transfer-requests/me` | ✅ `/me` (milik sendiri) | ✅ CG sendiri | ❌ | ✅ list |
| `PATCH /transfer-requests/:id` | ❌ | ❌ | ❌ | ✅ |
| `/pelayanan/checkins` (create/me) | ✅ | ✅ (jika punya CG) | ✅ (jika punya member) | ✅ (jika punya member) |
| `GET /pelayanan/checkins` (semua) | ❌ | ✅ CG sendiri | ❌ | ✅ semua |
| `GET /pelayanan/recap` | ❌ | ❌ | ❌ | ✅ |
| `POST /service-applications` | ✅ (stage ≥ Member Care Group) | ❌ | ❌ | ❌ |
| `GET /service-applications` | ✅ milik sendiri | ✅ CG sendiri | ❌ | ✅ semua |
| `PATCH /service-applications/:id/reviewed` | ❌ | ✅ CG sendiri | ❌ | ✅ |
| `/users*`, approve/reject pendaftar | ❌ | ❌ | ❌ | ✅ |
| CRUD `materi`, `announcements`, `renungan` | ❌ | ❌ | ❌ | ✅ |

---

## 5. Format Respons

Sukses:
```json
{ "data": { "...": "..." } }
```
Daftar berhalaman:
```json
{ "data": [], "meta": { "page": 1, "pageSize": 20, "total": 0, "totalPages": 1 } }
```
Error:
```json
{ "error": { "code": "VALIDATION_ERROR", "message": "Data yang dikirim tidak valid.", "details": [{ "path": "phone", "message": "..." }] } }
```
Kode error umum: `VALIDATION_ERROR` (400), `UNAUTHORIZED` / `INVALID_TOKEN` / `INVALID_CREDENTIALS` (401), `FORBIDDEN` / `PELAYANAN_LOCKED` (403), `NOT_FOUND` (404), `CONFLICT` / `PHONE_REGISTERED` / `ATTENDANCE_LOCKED` / `MEETING_PAST` (409), `LOGIN_LOCKED` (429 + header `Retry-After`), `INTERNAL_ERROR` (500).

---

## 6. Endpoint API (`/api/v1`)

### Auth (`/auth`)
| Method | Path | Akses | Keterangan |
|---|---|---|---|
| POST | `/register` | publik | Antre `pendingRegistration` (Nama + WA) |
| POST | `/login` | publik | `{ phone, password }` → `user + accessToken + refreshToken + expiresIn` |
| POST | `/refresh` | publik | `{ refreshToken }` → token pair baru (rotasi) |
| POST | `/logout` | auth | `{ refreshToken? }` → cabut sesi |
| GET | `/me` | auth | Profil akun + data anggota (alamat/kampus/tanggal lahir) |
| POST | `/change-password` | auth | `{ currentPassword, newPassword, refreshToken? }` |

### Users (`/users`) — profil & Super Admin
| Method | Path | Akses |
|---|---|---|
| PATCH | `/users/me` | auth (nama, alamat, universitas, tanggal lahir) |
| GET | `/users?role&careGroupId&search&page&pageSize` | super_admin |
| POST | `/users` | super_admin (`{ name, phone, role, careGroupId? }` → `{ user, temporaryPassword }`) |
| GET | `/users/:id` | super_admin |
| GET | `/users/pending-registrations` | super_admin |
| POST | `/users/pending-registrations/:id/approve` | super_admin (`{ careGroupId }` → `{ user, temporaryPassword }`) |
| DELETE | `/users/pending-registrations/:id` | super_admin |

### Care Groups (`/care-groups`)
| Method | Path | Akses | Keterangan |
|---|---|---|---|
| GET | `/care-groups/directory` | auth | Daftar semua CG (kode, nama, leader, jumlah, kapasitas) |
| GET | `/care-groups` | auth | CG sesuai peran (jemaat/admin: CG sendiri; coach: CG binaan; super: semua) |
| GET | `/care-groups/statistics` | admin/coach/super_admin | Rata-rata kehadiran + coverage Bertumbuh/Beranting/Berakar |
| GET | `/care-groups/:id` | auth (scoped) | Detail + anggota + pertemuan + kehadiran + foto + avgAttendance |
| POST | `/care-groups` | super_admin | Buat CG (kode KKNN otomatis) + Leader awal |
| PATCH | `/care-groups/:id` | super_admin | Ubah nama, kategori, kutipan, deskripsi, jadwal, lokasi, frekuensi |
| PUT | `/care-groups/:id/description` | admin CG / super_admin | Deskripsi profil CG |
| PUT | `/care-groups/:id/jobdesk` | admin CG / super_admin | `{ items: string[] }` Jobdesk Pengurus CG |
| PATCH | `/care-groups/:id/leader` | super_admin | `{ memberId }` |
| PATCH | `/care-groups/:id/coach` | super_admin | `{ coachId: string \| null }` |
| POST | `/care-groups/:id/members` | admin CG / super_admin | Tambah anggota (`Anggota Baru`) |
| PATCH | `/care-groups/:id/members/:memberId` | admin CG / super_admin | Edit data anggota |
| POST | `/care-groups/:id/members/:memberId/promote` | admin CG / super_admin | Naik satu tahap; Kandidat Leader → akun `admin` + `temporaryPassword` |
| POST | `/care-groups/:id/members/:memberId/move` | super_admin | Pindah CG langsung |
| POST | `/care-groups/:id/meetings` | admin CG / super_admin | Tambah pertemuan + event Jadwal tertaut |
| PATCH | `/care-groups/:id/meetings/:meetingId` | admin CG / super_admin | Edit hanya pertemuan belum lewat; event tertaut ikut diperbarui |
| PATCH | `/care-groups/:id/meetings/:meetingId/attendance/:memberId` | admin CG / super_admin | `{ present?, note? }`; ditolak bila > 14 hari |
| POST | `/care-groups/:id/activity-photos` | admin CG / super_admin | `{ caption, date }` |

### Transfers, Events, Content, Prayers, Pelayanan, Applications
| Method | Path | Akses |
|---|---|---|
| POST | `/transfer-requests` | admin (`{ memberId, toGroupId, reason }`) |
| GET | `/transfer-requests?status` | admin (CG sendiri) / super_admin (riwayat sendiri anggota: `GET /transfer-requests/me`) |
| PATCH | `/transfer-requests/:id` | super_admin (`{ approve: boolean }`) |
| GET | `/events?category&from&to` | semua role login (read-only; dibutuhkan member untuk Shema Growth) |
| POST / PATCH / DELETE | `/events`, `/events/:id` | admin/coach/super_admin (aturan kategori di atas) |
| GET | `/renungan`, `/renungan/:id` | auth |
| POST | `/renungan/:id/like`, `/renungan/:id/comments`, `/renungan/:id/checkin` | auth |
| POST / PATCH / DELETE | `/renungan`, `/renungan/:id` | super_admin |
| GET | `/materi` | auth |
| POST / PATCH / DELETE | `/materi`, `/materi/:id` | super_admin |
| GET | `/announcements` | auth |
| POST / PATCH / DELETE | `/announcements`, `/announcements/:id` | super_admin |
| GET / POST / DELETE | `/prayers`, `/prayers/:id/pray`, `/prayers/:id` | coach/super_admin |
| GET | `/pelayanan/checkins/me` | auth |
| POST | `/pelayanan/checkins` | auth (butuh member + CG; tanggal ≤ hari ini; bidang dari katalog) |
| GET | `/pelayanan/checkins?careGroupId&memberId&page&pageSize` | admin / super_admin |
| GET | `/pelayanan/recap?careGroupId` | super_admin |
| POST | `/service-applications` | jemaat (stage ≥ Member Care Group) |
| GET | `/service-applications?reviewed&careGroupId&page&pageSize` | jemaat (sendiri) / admin (CG) / super_admin |
| PATCH | `/service-applications/:id/reviewed` | admin CG / super_admin (`{ reviewed: boolean }`) |
| GET | `/me/journey` | auth — 4 Faithful Journey |
| GET / PUT | `/me/growth`, `/me/growth/:milestoneId` | auth (`{ date: "YYYY-MM-DD" \| null }`) |
| POST / DELETE | `/me/other-trainings`, `/me/other-trainings/:id` | auth |
| GET / POST | `/me/invitations` | auth |
| GET | `/transfer-requests/me` | auth — riwayat permintaan pindah CG milik anggota sendiri |
| GET | `/meta` | publik — katalog referensi + tanggal bisnis |
| GET | `/health`, `/health/ready` | publik (root, bukan `/api/v1`) |

### Sync offline-first (`/sync`)

| Method | Path | Akses | Keterangan |
|---|---|---|---|
| POST | `/sync/push` | auth | `{ entries: [{ id, action, args, at }] }` → `{ acks, cursor }`; idempoten per `(userId, entry.id)` |
| GET | `/sync/pull?since=<cursor>` | auth | `{ cursor, changes }`; perubahan berupa `{ type: 'snapshot', data }` bila cursor berbeda, `[]` bila sama |

- **Push**: setiap entry diproses berurutan. `acks[]` berisi `{ id, ok: true }` atau `{ id, ok: false, retryable, code?, error? }`. Entry `ok:false, retryable:false` disimpan sebagai ditolak (client membuangnya); `retryable:true` tidak disimpan sehingga boleh dikirim ulang. Maksimal 100 entry per request.
- **Action yang didukung**: `rejectPendingRegistration`, `checkInPelayanan`, `markSaatTeduhDone`, `toggleRenunganLike`, `addRenunganComment`, `setGrowthDate`, `addOtherTraining`, `removeOtherTraining`, `addInvitation`, `addPrayer`, `prayFor`, `submitServiceApplication`, `toggleApplicationReviewed`, `toggleAttendance`, `setAttendanceNote`, `addMemberToGroup`, `moveMember`, `addEvent`, `addMeetingToGroup`, `updateMeeting`, `setCgDescription`, `addCareGroup`, `setCareGroupLeader`, `setCareGroupCoach`, `updateProfile`, `requestMemberTransfer`, `resolveTransferRequest`, `setPengurusJobdesk`, `addMateri`, `addActivityPhoto`. RBAC tetap dicek di server per action.
- **Online-only** (`retryable:false`, code `SYNC_ACTION_ONLINE_ONLY`): `registerUser`, `createUser`, `approvePendingRegistration`, `promoteMember` — karena membuat kata sandi sementara yang hanya boleh muncul sekali / pendaftaran publik.
- **Pull**: `changes` berisi snapshot data sesuai peran (user, CG + detail scoped, directory, materi, events, announcements, renungan, prayers, pelayanan, pengajuan, transfer, invitations, journey, growth, statistik, user + pending untuk Super Admin, meta). Cursor adalah revisi global; setiap mutasi authenticated yang sukses menaikkan revisi sehingga pull mengembalikan snapshot lagi.

### Uploads (`/uploads`)

| Method | Path | Akses | Keterangan |
|---|---|---|---|
| POST | `/uploads` | auth | `multipart/form-data` field `file` (gambar JPG/PNG/WEBP/GIF/HEIC, maks. `UPLOAD_MAX_FILE_SIZE_MB`) → `{ filename, url, mimeType, size }` |
| GET | `/uploads/:filename` | auth | Mengembalikan file gambar (Bearer token wajib, sama seperti endpoint lain) |

Upload memakai **multer** (`diskStorage`) dan diadaptasi ke Fastify lewat content-type parser `multipart/form-data` + `request.raw`/`reply.raw`. URL hasil upload dapat dipakai di:
- `POST /care-groups/:id/activity-photos` → field `url`;
- `POST/PATCH /announcements` → `images[].url`;
- `POST/PATCH /renungan` → `imageUrl`.
Foto profil belum punya kolom/endpoint terpisah — gunakan `POST /uploads` dulu untuk URL-nya.

---

## 7. Aturan bisnis penting

- **Tanggal kalender**: semua tanggal domain disimpan `DATE` dan diperlakukan sebagai hari kalender `YYYY-MM-DD`; tidak bergantung timezone perangkat.
- **Tanggal bisnis** (`clock.today()`): memakai `APP_TODAY` bila diisi (default `.env.example` = `2026-08-13` agar cocok dengan seed), atau tanggal real `Asia/Jakarta`.
- **Kehadiran**: lock 14 hari sejak tanggal pertemuan (`isAttendanceLocked`), ditegakkan di service (bukan hanya UI).
- **Pertemuan**: hanya pertemuan belum lewat yang bisa diedit; tanggal baru juga tidak boleh sudah lewat. Event di `/events` tertaut lewat `meetingId` dan ikut diperbarui (memperbaiki bug T6 frontend).
- **Promosi anggota**: satu tahap setiap kali (`Anggota Baru/Anggota → Pengurus CG → Calon Leader → Kandidat Leader`). Kandidat Leader membuat/menghubungkan akun `admin` untuk CG yang sama dan mengembalikan kata sandi sementara **sekali**.
- **Graduasi Member Care Group**: saat kehadiran dicatat dan total kehadiran pertemuan lampau mencapai 4, akun tertaut yang masih di bawah `active` otomatis naik ke `active` (memperbaiki gap T5 frontend; tidak pernah menurunkan).
- **Pindah CG**: anggota pindah, peran reset `Anggota`, akun tertaut ikut pindah; akun `admin` tertaut diturunkan ke `jemaat`; jika dia Leader, slot leader CG asal dikosongkan.
- **Pokok doa**: anonim secara default; permintaan anonim tidak menyimpan `authorId`/nama. Aksi "Doakan" idempoten per akun (tabel `PrayerPrayed` + counter transaksional).
- **Temu Firman**: like toggle per akun; komentar 1× per akun per renungan; check-in hanya untuk renungan terbaru (hari ini), idempoten.
- **Presensi pelayanan**: bidang divalidasi terhadap katalog; tanggal tidak boleh masa depan; rekap menghitung orang berbeda per bidang.
- **Ajukan Pelayanan**: hanya `jemaat` dengan stage ≥ `active`; role SDA divalidasi; ditinjau Leader CG-nya atau Super Admin.
- **Statistik**: Bertumbuh/Beranting dihitung untuk semua anggota; Berakar hanya untuk anggota yang punya akun login (penyebut = anggota eligible), sama seperti aturan frontend.
- **Kontak Leader**: pada `GET /care-groups/:id`, Anggota (`jemaat`) tetap tidak melihat kontak anggota lain, tetapi `phone` Leader CG-nya dikirim (hanya phone) untuk Contact Us di Home mobile.
- **Event untuk Anggota**: `GET /events` boleh dibaca semua role yang sudah login (dibutuhkan untuk jadwal milestone Shema Growth), sedangkan create/update/delete tetap staff dan aturan kategori.
- **Akun baru**: kata sandi sementara 10 karakter CSPRNG (huruf + angka), di-hash Argon2id, dikembalikan sekali di respons.

---

## 8. Testing & kualitas

```bash
npm run typecheck   # TypeScript strict + noUncheckedIndexedAccess
npm test            # 4 suite / 25 unit test (domain + validasi + Argon2)
npm run build       # compile ke dist/
```

Smoke test integrasi (butuh DB yang sudah di-migrate + di-seed; **destruktif** terhadap data uji):
```bash
npm run db:seed
DATABASE_URL="mysql://shema:shema@127.0.0.1:3306/shema_caregroup" \
JWT_SECRET="..." APP_TODAY="2026-08-13" NODE_ENV=test npm run smoke
```
`scripts/smoke.ts` menguji 83 request: health, login 4 peran, refresh rotation + reuse detection, RBAC/scoping, detail CG & privasi kontak, tambah anggota, deskripsi CG, validasi tanggal lahir, edit pertemuan + sinkron event, lock kehadiran 14 hari, transfer request + approve, promosi sampai Kandidat Leader + login akun baru, renungan (like/comment/check-in), pokok doa anonim + idempoten, presensi + rekap, pengajuan pelayanan, journey/growth/invitation, statistik, approve/reject pendaftar, aturan kategori event, dan lockout login 5×.

---

## 9. Keamanan & catatan produksi

- Ganti `JWT_SECRET` dengan nilai acak kuat (≥ 32 byte); jangan commit `.env`.
- Jalankan di belakang TLS (reverse proxy/load balancer); aktifkan HSTS di level proxy.
- `helmet`, CORS dibatasi ke origin aplikasi, rate limit global 300 req/menit + per-route auth.
- `trustProxy` aktif di produksi agar IP di audit log benar di belakang proxy.
- Gunakan user MySQL dengan privilege minimal (`SELECT/INSERT/UPDATE/DELETE` + DDL saat migrasi); jalankan `prisma migrate deploy` saat deploy.
- Seed demo hanya untuk development/staging — jangan jalankan di produksi berisi data asli.
- Rahasia & data pribadi: audit log tidak menyimpan body/args; error 500 generik; log tidak mencatat token/sandi.
- Wajib dilengkapi sebelum rilis nyata (mengacu `mobile/SECURITY.md`): OTP verifikasi nomor WA, persetujuan privasi (UU PDP), persetujuan eksplisit pokok doa, kebijakan retensi/penghapusan, backup terenkripsi, monitoring/alerting, rotasi kunci, dan penyambungan `RemoteSyncService` di mobile ke `/sync/push` & `/sync/pull`.
- File upload disimpan di disk lokal (`UPLOAD_DIR`) — untuk produksi sebaiknya pindah ke object storage/volume persisten dan batasi akses file sesuai kebutuhan.

### Belum termasuk (tahap berikutnya)
- Integrasi frontend web/mobile ke API ini (saat ini keduanya masih mock localStorage/SQLite).
- Wiring `SyncService` mobile ke `/sync/push` & `/sync/pull` (kontrak `mobile/src/platform/sync.ts` sudah terpenuhi di sisi backend, tetapi `createSyncService()` masih `LocalOnlySyncService`).
- Notifikasi push/WA dan OTP.
- Foto profil (kolom/endpoint khusus) dan avatar user.
- Endpoint manajemen akun lanjutan (ubah role/nonaktifkan/hapus user) di luar create/approve/reject/promote yang sudah ada.
