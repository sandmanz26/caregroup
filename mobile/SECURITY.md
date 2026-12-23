# Keamanan & Privasi — Shema (mobile)

Dokumen ini menjelaskan model ancaman aplikasi, kontrol yang sudah ada di klien, dan yang **wajib**
dikerjakan di sisi server saat backend dibuat. Aplikasi menyimpan data pribadi anggota gereja, jadi
perlakukan semuanya sebagai data pribadi sesuai **UU PDP No. 27 Tahun 2022**.

> Status: backend sudah terintegrasi (auth JWT + refresh rotation, RBAC server, sync `/sync/push`
> & `/sync/pull`). Data server di-cache di SQLCipher terenkripsi; token & sesi di SecureStore.
> Kontrol klien di bawah melindungi data **di perangkat** dan tidak menggantikan otorisasi server.

## 1. Kelas data

| Kelas | Contoh | Perlakuan |
| --- | --- | --- |
| Kredensial | kata sandi, hash, kunci enkripsi DB, token sesi | Tidak pernah di SQLite/log; hash + kunci + sesi hanya di Keychain/Keystore |
| Data pribadi (PII) | nama, Nomor WA, alamat, kampus, tanggal lahir, riwayat kehadiran | Terenkripsi saat disimpan; tidak masuk log; tidak masuk backup OS |
| Data sensitif | pokok doa (bisa memuat kesehatan, keluarga, kepercayaan) | Sama seperti PII + perlu persetujuan eksplisit (lihat bagian 10) |
| Data publik gereja | jadwal, renungan, materi, kontak gereja | Tidak sensitif |

## 2. Penyimpanan terenkripsi (at rest)

- Data aplikasi disimpan di **`expo-sqlite` dengan SQLCipher** (config plugin
  `["expo-sqlite", { "useSQLCipher": true }]` di `app.json`), satu tabel `kv(key, value)`.
  Kode: `src/platform/storage.ts`.
- Kunci: 256-bit acak (`expo-crypto`), disimpan di **`expo-secure-store`** dengan
  `WHEN_UNLOCKED_THIS_DEVICE_ONLY` (iOS Keychain / Android Keystore). `PRAGMA key = "x'<hex>'"`
  adalah perintah **pertama** pada setiap koneksi.
- Kunci hilang atau file tidak bisa didekripsi (mis. file dipulihkan dari backup tanpa kunci) → file
  dihapus dan dibuat ulang dengan kunci baru (data lokal hilang; saat ada backend, data dipulihkan
  lewat sinkronisasi).
- **Fail closed:** jika penyimpanan terenkripsi tidak tersedia (web, SQLCipher gagal), aplikasi memakai
  penyimpanan **memori saja**. Tidak pernah menulis PII sebagai plaintext. Pengaturan menampilkan
  peringatan pada kondisi ini.
- **Migrasi sekali jalan:** payload lama `AsyncStorage['shema:v1']` dibaca, kata sandi plaintext di
  dalamnya di-hash, ditulis ke DB terenkripsi, diverifikasi dengan baca-ulang, lalu kunci AsyncStorage
  **dihapus** (juga bila payload rusak). Lihat `migrateLegacyAsyncStorage` dan `upgradeSerialized`.
- Penulisan di-debounce (400 ms) dan di-flush saat aplikasi masuk background.

## 3. Kredensial

- State **tidak pernah** berisi kata sandi plaintext. Akun menyimpan `credential = { v, salt, hash,
  iterations }`. `authUser`/`allUsers` yang diberikan ke layar tidak memuat kredensial.
- Hash: SHA-256 berulang (2000 putaran, `expo-crypto`) dengan salt acak 128-bit per pengguna + *pepper*
  konstan (`src/platform/config.ts` → `PASSWORD_HASH`). **Ini hanya pengganti sementara.** Pepper ada di
  dalam bundel aplikasi sehingga bukan rahasia; ia hanya mempersulit tabel yang sudah dihitung. Perlindungan
  sebenarnya harus berasal dari server (bcrypt/argon2id). Setiap kredensial menyimpan jumlah putarannya
  sendiri, jadi menaikkan `ITERATIONS` aman.
- Kata sandi sekali-pakai untuk akun baru (`createUser`, `approvePendingRegistration`, `promoteMember`)
  dibuat dengan CSPRNG, memenuhi kebijakan, di-hash sebelum masuk state, dan hanya dikembalikan ke
  pemanggil untuk ditampilkan satu kali.
- Kebijakan kata sandi **baru**: 8–128 karakter, minimal satu huruf dan satu angka (`validateNewPassword`).
  Akun demo (`demo123`) hanya ada sebagai hash seed dan hanya bisa dipakai saat mode demo aktif.
- Pesan galat login selalu sama ("Nomor WA atau kata sandi salah.") dan nomor yang tidak ada tetap
  menjalankan hashing semu agar waktu respons tidak membocorkan keberadaan akun.
- Nomor WA dinormalisasi (`+62`, `62`, `0`, spasi, tanda hubung) sebelum dibandingkan/disimpan.

## 4. Sesi & pembatasan percobaan login

- Catatan sesi `{ userId, createdAt, lastActiveAt }` disimpan di **SecureStore**, bukan di blob SQLite
  (blob tidak memuat `authUserId`). Kode: `src/platform/session.ts`, `src/domain/session.ts`.
- **Idle timeout 30 menit** (`SECURITY.SESSION_IDLE_TIMEOUT_MS`): `lastActiveAt` diperbarui saat ada aksi
  (dibatasi 1×/menit), detak 60 detik saat foreground, dan seketika saat masuk background. Kembali ke
  foreground / buka aplikasi setelah >30 menit → sesi dihapus dan Login menampilkan pemberitahuan. Usia
  sesi maksimum 30 hari. Jam yang dimundurkan dianggap kedaluwarsa.
- Bila keychain bertahan setelah instal ulang (iOS) tetapi database baru, sesi lama dibuang.
- **Throttling:** 5 kegagalan berturut-turut → kunci 60 detik (`LOGIN_MAX_FAILURES`, `LOGIN_LOCKOUT_MS`),
  pesan Indonesia dengan hitung mundur. Status disimpan di SecureStore (restart tidak mengatur ulang) dan
  dicerminkan di memori (keychain yang gagal tidak membuka kunci). Hitungan bersifat per-perangkat.
- **Logout** menghapus catatan sesi, mengosongkan `authUserId` di memori, dan melakukan flush. Layar
  terproteksi di-unmount oleh `Stack.Protected` sehingga state lokal layar (mis. kata sandi sekali-pakai
  yang sedang ditampilkan) ikut hilang.

### 4a. Pagar peran di klien (UX, bukan kontrol akses)

`RequireRole` (`src/features/shared/RequireRole.tsx`) membungkus route yang dibatasi dan mengalihkan
(`Redirect`) bila peran tidak cocok; aturannya satu sumber di `ROUTE_ROLES` (`src/domain/logic/access.ts`,
mengikuti `prd.md` §4 dan Decision Log #6/#15):

| Route | Peran yang boleh | Selain itu |
| --- | --- | --- |
| `/admin` | Ketua Komsel, Coach, Super Admin (tiap peran mendapat panelnya sendiri) | ke Home |
| `/jadwal` | Ketua Komsel, Coach, Super Admin | ke Home |
| `/doa` | Coach, Super Admin | ke Home |
| `/presensi` (tab) | Anggota | ke `/presensi-pelayanan` |

Pagar ini hanya mencegah deep link mendarat di layar yang disembunyikan navigasi. **Seluruh data jemaat masih ada
di memori klien**, jadi siapa pun yang bisa memodifikasi aplikasi melewatinya. **RBAC di server wajib** (bagian 9
butir 3): server harus menolak permintaan dari peran yang tidak berhak, tanpa mengandalkan UI.

### 4b. Kata sandi sementara (sekali tampil)

Kata sandi yang dibuat aplikasi (Buat User, setujui pendaftar, naikkan ke Kandidat Leader) hanya hidup di state
layar yang menampilkannya, lewat `src/ui/OneTimeSecret.tsx`: tersamarkan sampai "Tampilkan"; "Salin" memakai
`expo-clipboard` dan menghapus clipboard setelah 60 detik **hanya bila isinya masih kata sandi itu**
(`src/platform/clipboard.ts`); hilang otomatis setelah 60 detik, saat `AppState` bukan `active`, dan saat unmount.
Tidak ada *accessibility live region* yang membacakan nilainya; yang diumumkan hanya "Kata sandi sementara dibuat".
Kata sandi tidak masuk teks `Notice`, log, atau outbox.

## 5. Mode demo

`extra.demoMode` (`app.json`, bisa dipaksa lewat `SHEMA_DEMO_MODE=false` di `app.config.ts`/profil EAS
`production`). Bila **mati**: daftar "Mode demo" di Login tersembunyi, `loginDemo` tidak ada, "Reset data
demo" tersembunyi dan menjadi no-op, akun demo bawaan **tidak bisa login** (juga lewat form), dan
FLAG_SECURE Android aktif. Plaintext kata sandi demo tidak ada di kode sumber; hanya hash seed
(diverifikasi oleh unit test). Data contoh (Care Group, anggota fiktif) tetap ikut bundel; build produksi
sungguhan harus memulai dari data kosong / dari server.

## 6. Perangkat hilang, backup, tangkapan layar

- **Perangkat hilang:** data terenkripsi, kunci hanya terbaca saat perangkat terbuka dan tidak pindah ke
  perangkat lain. Sesi berakhir setelah 30 menit tanpa aktivitas. Tetap sarankan kunci layar + enkripsi
  perangkat; saat backend ada, sediakan *remote sign-out/revoke*.
- **Backup:** `android.allowBackup: false`; file SQLite terenkripsi dan kuncinya `...THIS_DEVICE_ONLY`
  (tidak ikut backup iCloud/Google). Hasil: backup tidak memuat data yang bisa dibaca.
- **App switcher / recents** (`src/ui/PrivacyShield.tsx`, pendekatan paling tidak mengganggu):
  - iOS: tampilan kosong berlogo menutupi aplikasi saat `AppState` ≠ `active`, ditambah
    `enableAppSwitcherProtectionAsync` (blur native). Tangkapan layar/rekaman **tidak** diblokir.
  - Android: thumbnail recents hanya bisa disembunyikan dengan `FLAG_SECURE`
    (`preventScreenCaptureAsync`), aktif selama pengguna masuk (dan bukan mode demo). Efek samping: layar
    juga tidak bisa di-screenshot. Overlay berlogo tetap ditampilkan saat background.
- Bagikan/Salin: hanya teks renungan (data publik) yang dibagikan lewat Share; tidak ada data anggota.

## 7. Log

Tidak ada `console.*` di `src/` selain `src/platform/log.ts`, yang tidak melakukan apa pun di build rilis
(`__DEV__`). Jangan pernah mencatat state, nama, nomor WA, isi doa, atau kredensial. Catat nama kejadian
dan kode galat saja.

## 8. Offline & outbox

- `useOnline()` (`src/platform/network.ts`, `expo-network`); `OfflineBanner` di atas aplikasi saat offline.
- Setiap aksi store yang mengubah data menambahkan entri ke **outbox** terenkripsi (`id`, nama aksi,
  argumen tanpa rahasia, waktu). Aksi sesi/kredensial (`signIn`, `logout`, `changePassword`,
  `setCredential`, `setFontScale`) tidak masuk outbox; kata sandi sekali-pakai tidak pernah ada di argumen.
  Maksimum 1000 entri (yang terlama dibuang).
- `SyncService` (`src/platform/sync.ts`): `push(entries) → acks`, `pull(since) → { cursor, changes }`
  (kontrak lengkap di komentar berkas). Saat ini `LocalOnlySyncService` hanya mengakui semua entri
  (data tetap di perangkat) agar outbox kosong saat online; jumlah tertunda tampil di Pengaturan.
  `pull` belum dihubungkan ke state.
- Aksi yang butuh jaringan/OS (`src/platform/actions.ts`): tel:, Share, tautan http(s) gagal dengan pesan
  Indonesia saat offline atau bila `Linking` tidak bisa membukanya. Saat gambar jarak jauh ditambahkan,
  pakai `expo-image` dengan placeholder dan jangan anggap koneksi ada.

## 9. Yang WAJIB ada di server saat backend datang

1. **TLS** 1.2+ saja (HSTS). Pertimbangkan *certificate/public-key pinning* untuk domain API dengan pin
   cadangan dan jalur rotasi (mis. `expo-build-properties`/modul pinning), karena pinning yang salah bisa
   mengunci pengguna.
2. **Autentikasi server:** kata sandi di-hash **argon2id** (atau bcrypt cost ≥ 12) + pepper di sisi server;
   token akses berumur pendek + refresh token yang diputar dan bisa dicabut, disimpan di SecureStore.
   Rate-limit dan deteksi *credential stuffing* di server (throttling klien hanya pelengkap). Hapus
   `PASSWORD_HASH` klien dan hash seed demo.
3. **RBAC dipaksa di server.** Saat ini klien memuat seluruh data jemaat di memori dan menyaringnya di UI;
   itu bukan kontrol akses. Server harus mengembalikan hanya data yang boleh dilihat peran (Anggota: data
   sendiri + Care Group-nya; Ketua Komsel: Care Group-nya; Coach: Care Group binaan; Super Admin sesuai
   kebutuhan) dan memvalidasi ulang setiap perubahan, termasuk batas panjang di `src/domain/validation.ts`.
4. **Audit log** yang tak bisa diubah untuk akses/ubah/ekspor data pribadi dan aksi admin (siapa, apa,
   kapan, dari mana), dengan retensi terbatas.
5. **Idempotensi & resolusi konflik:** `id` outbox dipakai sebagai kunci idempotensi; server otoritatif.
6. **Retensi & penghapusan (UU PDP):** kebijakan retensi tertulis (mis. data anggota tidak aktif dihapus
   atau dianonimkan setelah N tahun); alur permintaan subjek data: akses/salinan, koreksi, penghapusan,
   penarikan persetujuan — jawab dalam batas waktu yang ditetapkan UU PDP; hapus juga dari backup server
   pada siklus berikutnya. Tunjuk Pengendali/Pelindung Data Pribadi dan siapkan prosedur notifikasi
   kegagalan pelindungan data (pemberitahuan tertulis ke subjek data dan lembaga dalam 3×24 jam).
7. **Persetujuan pokok doa:** pokok doa dapat memuat data sensitif (kesehatan, keluarga). Minta
   persetujuan eksplisit dan terpisah saat mengirim; pilih visibilitas (anonim / Care Group / gereja);
   izinkan menarik atau menghapus kapan saja; jangan tampilkan ke peran yang tidak perlu. (Klien saat ini:
   sakelar "Kirim sebagai anonim" default aktif, permintaan anonim tidak menyimpan nama penulis, `careGroupId`
   dicatat, dan daftar hanya terlihat oleh Super Admin dan Coach lewat pagar UX bagian 4a.)
8. **Persetujuan pendaftaran:** catat versi pemberitahuan privasi yang disetujui, tujuan pemakaian Nomor
   WA (mis. hanya untuk komunikasi Care Group), dan tanggal persetujuan. Verifikasi kepemilikan nomor (OTP)
   sebelum membuat akun.
9. **Pengamanan data di server:** enkripsi at-rest, pemisahan lingkungan, data uji tanpa PII asli, backup
   terenkripsi, manajemen rahasia, dan pemindaian dependensi.
10. **Rilis:** `SHEMA_DEMO_MODE=false` di profil produksi (sudah di `eas.json`), tanpa akun/data demo.

## 10. Risiko yang diterima / belum ditangani

- Pepper dan jumlah putaran hash ada di klien (pengganti sementara, lihat bagian 3).
- Seluruh data jemaat ada di memori klien untuk semua peran sampai RBAC server ada.
- Tidak ada deteksi root/jailbreak dan tidak ada pengunci biometrik (bisa ditambah: `expo-local-authentication`
  sebagai lapisan kedua sebelum membuka sesi).
- Throttling bersifat per-perangkat; penyerang dengan perangkat yang bisa dimanipulasi (root) dapat melewatinya.
- Bila penyimpanan terenkripsi tidak tersedia dan ada payload AsyncStorage lama, payload itu tidak
  dimigrasikan dan tidak dihapus (menghindari kehilangan data); kasus ini hanya terjadi bila SQLCipher gagal.
