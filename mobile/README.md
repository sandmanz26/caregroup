# Shema — aplikasi mobile (React Native / Expo)

Aplikasi Care Group GKI Gejayan untuk iOS dan Android. Isi, alur, dan aturan bisnis mengikuti
hi-fi web (`../hifi`) yang sudah disetujui; tampilannya dibangun ulang dengan komponen native.

## Menjalankan

```bash
npm install            # sekali
npx expo run:ios       # development build di simulator iOS (butuh Xcode)
npx expo run:android   # development build di emulator Android (butuh Android Studio)
```

Aplikasi memakai modul native (tab bar native, gesture handler, reanimated), jadi jalankan sebagai
**development build**, bukan Expo Go.

Login memakai akun backend (seed backend: Calvin `0812-1111-2222`, Andra `0812-3456-7890`, Pdt. Budi
`0812-9999-0000`, Pdt. Yohanes `0812-8888-3333`; sandi `demo123`). Mode demo lokal sudah dihapus dari UI;
sesi disimpan di SecureStore dan data lokal tetap terenkripsi SQLCipher (lihat bagian Keamanan).

### Dependensi native & dev build

Penyimpanan terenkripsi dan keamanan memakai modul native: `expo-sqlite` (SQLCipher lewat config plugin),
`expo-secure-store`, `expo-crypto`, `expo-network`, `expo-screen-capture`. Setelah mengubah `app.json` /
menambah modul ini, regenerasi proyek native lalu build ulang dev build:

```bash
npx expo prebuild --clean   # ios/ dan android/ digenerate dari app.json (CNG)
npx expo run:ios            # atau run:android
```

Jika `npx expo install` gagal dengan ERESOLVE (peer dependency), ulangi dengan
`npx expo install <paket> -- --legacy-peer-deps`.

## Debugging dengan Reactotron (development saja)

Reactotron aktif hanya saat `__DEV__` dan tidak diikutkan di bundle rilis, test, atau web. Yang tersedia:
log console (`console.log/warn/debug`), error global, browser AsyncStorage, dan timeline request/response
axios (termasuk refresh token). Header `Authorization`/`Cookie`, password, token, dan secret di-redact
menjadi `[REDACTED]` sebelum dikirim ke aplikasi desktop.

1. Unduh dan buka Reactotron desktop dari https://github.com/infinitered/reactotron/releases (port 9090).
2. Jalankan development build seperti biasa (`npx expo run:ios` atau `npx expo run:android`). Aplikasi
   otomatis tersambung ke host Metro yang sedang dipakai.
3. Untuk emulator Android atau device via USB, teruskan port Reactotron:
   ```bash
   adb reverse tcp:9090 tcp:9090
   ```
4. Jika device fisik tidak terdeteksi otomatis, isi host komputer di `.env.local` lalu restart Metro:
   ```env
   EXPO_PUBLIC_REACTOTRON_HOST=192.168.1.10
   ```

Implementasi: `src/platform/reactotron.ts` (konfigurasi + plugin axios) dan `src/platform/redact.ts`.

## Pemeriksaan kualitas

```bash
npm run typecheck   # TypeScript strict
npm run lint        # eslint-config-expo
npm test            # Jest (domain, store, validator, hash sandi, throttling, sesi, outbox, migrasi)
npx expo-doctor     # konfigurasi & versi dependency
```

## Struktur

```
src/
  app/            rute expo-router saja (re-export layar dari features/)
  features/       layar per area: home, komsel, temu-firman, presensi, admin, profil, tentang, jadwal, doa, auth
  ui/             design system: token (palet logo 60/30/10) + komponen
  domain/         entity, kontrak repository, tipe, logika murni + unit test
  application/    Zustand stores (auth/sync/ui) + hook React Query per fitur (queries + mutations offline)
  infrastructure/ axios client + interceptor, zod DTO/mapper, repositories, SecureStore, SQLCipher KV, sync cache, query client
  presentation/   provider Query/Auth/Sync + komponen lintas layar
  platform/       utilitas native/runtime: storage SQLCipher, jaringan, clipboard, actions, log
assets/           ikon, splash, logo, ilustrasi Faithful Journey
```

## Navigasi

Tab native (maks. 5): Home · Care Group · Firman · Presensi (anggota) / Admin (peran lain) · Profil.
Jadwal, Doa, Pengaturan, Tentang, dan Presensi untuk non-anggota adalah layar bertumpuk dengan
header native. Lihat `../prd.md` Decision Log #23–24.

## Build & rilis

`eas.json` berisi profil `development`, `preview` (APK/internal), dan `production`.
`npx eas-cli@latest build --profile production --platform all` setelah akun EAS terhubung.

**Update OTA (`eas update`) belum aktif.** Channel EAS sengaja dihapus dari `eas.json` karena `expo-updates`
butuh proyek EAS (`updates.url` berisi ID proyek dari akun EAS). Saat akun sudah ada:
`npx expo install expo-updates`, jalankan `npx eas-cli@latest init` (mengisi `extra.eas.projectId` dan
`updates.url` di `app.json`), tambahkan `"runtimeVersion": { "policy": "appVersion" }`, lalu kembalikan
`"channel": "development" | "preview" | "production"` pada profil build di `eas.json`.

Izin Android yang tidak dipakai (mikrofon, kamera, lokasi, penyimpanan eksternal, overlay) diblokir lewat
`android.blockedPermissions` di `app.json`; hapus dari daftar itu bila fitur yang membutuhkannya ditambahkan.

### Resolusi dependensi (repo induk)

`../node_modules` milik aplikasi web memuat React 19.2.x yang berbeda. `metro.config.js` hanya memakai
`node_modules` proyek ini (folder induk diblokir), `package.json` → `expo.autolinking.searchPaths` membatasi
autolinking ke `./node_modules`, dan Jest memakai `roots`/`moduleDirectories` yang sama. `react-dom` dipasang di
sini hanya sebagai peer dependency Expo/expo-router agar tidak dicari ke folder induk. Jangan menghapus
`metro.config.js` atau pengaturan itu.


## Integrasi API (fondasi + auth)

Backend sekarang dipakai untuk autentikasi. Siapkan URL backend di `.env.local` (gitignored), contoh ada di `.env.example`:

```bash
cp .env.example .env.local
# iOS Simulator      -> http://localhost:3000
# Android Emulator   -> http://10.0.2.2:3000
# Device fisik       -> http://<IP-komputer>:3000
```

Variabel yang dibaca: `EXPO_PUBLIC_API_URL` (tanpa `/api/v1`; client menambahkan sendiri).

Struktur clean architecture yang mulai dipakai:

```
src/
  domain/           # entity + kontrak repository (AuthRepository, tipe auth)
  application/      # state sesi (zustand) + hook React Query auth (useLoginMutation, dll)
  infrastructure/   # config env, axios client + interceptor refresh, zod DTO, mapper, secure session storage, query client
  presentation/     # provider Query + Auth, layar & komponen (masih menyusun ke folder presentation bertahap)
  app/              # route expo-router
```

Alur auth:
- login/register/logout/refresh/me/ubah profil/ubah sandi memakai API backend;
- access token + refresh token + user cache disimpan di SecureStore (`shema.auth.session.v2`);
- refresh token dirotasi single-flight di axios interceptor (aman terhadap reuse detection backend);
- `GET /auth/me` direvalidasi saat online, tetapi user cache tetap dipakai saat offline (offline-first);
- idle timeout 30 menit & umur sesi 30 hari tetap berlaku di klien.

Catatan fase: layar data lain (Care Group, Firman, Presensi, Admin, dll) **belum** dipindahkan ke API pada fase ini dan masih memakai store lokal lama; migrasi data + `RemoteSyncService` (`/sync/push`, `/sync/pull`) adalah fase berikutnya. Mode demo login sudah dihapus.

## Keamanan

Ringkasan (detail, model ancaman, dan syarat sisi server ada di [`SECURITY.md`](./SECURITY.md)):

- Data disimpan di SQLite + SQLCipher; kuncinya acak 256-bit di Keychain/Keystore (`WHEN_UNLOCKED_THIS_DEVICE_ONLY`).
  Payload lama AsyncStorage dimigrasikan sekali lalu dihapus.
- Sandi tidak pernah disimpan atau dibawa di state: hanya hash bergaram (pengganti sementara sampai ada auth server).
- Sesi di SecureStore, otomatis berakhir setelah 30 menit tidak aktif; 5 kali gagal masuk → kunci 60 detik.
- Tampilan disamarkan di app switcher; Android memakai FLAG_SECURE saat sudah masuk (bukan mode demo).
- Offline: banner, outbox perubahan yang tersimpan terenkripsi, dan `SyncService` yang siap dihubungkan ke API.
- Kata sandi sementara untuk akun baru tampil sekali lewat `OneTimeSecret` (tersamarkan; hilang setelah 60 detik,
  saat ke background, dan saat layar ditutup; clipboard dibersihkan bila tidak berubah).
- Layar yang dibatasi peran (`/admin`, `/jadwal`, `/doa`, tab Presensi) dijaga `RequireRole` — itu pagar UX, bukan
  kontrol akses; RBAC server tetap wajib.
- Tidak ada `console.*` di luar `src/platform/log.ts` (no-op di rilis).

## Batasan saat ini

Runtime mobile sudah 100% API: auth, seluruh layar data, query, mutation, dan offline-first (snapshot
pull + outbox push + cache terenkripsi). Notifikasi push dan foto asli adalah tahap berikutnya.
Aplikasi belum diuji di perangkat/simulator karena blocker build (§HANDOVER).
