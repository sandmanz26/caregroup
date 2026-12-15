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

Akun demo ada di layar Masuk saat mode demo aktif (Calvin — Anggota, Andra — Ketua Komsel, Pdt. Budi —
Super Admin, Pdt. Yohanes — Coach; ketuk saja, atau ketik Nomor WA-nya dengan kata sandi `demo123`). Data
disimpan di perangkat dalam database **terenkripsi** (lihat bagian Keamanan) dan bisa dikembalikan lewat
Pengaturan → Reset data demo. Tanggal "hari ini" dikunci 13 Agustus 2026.

### Mode demo

`extra.demoMode` di `app.json` (nilai awal `true`). Build produksi mematikannya lewat
`SHEMA_DEMO_MODE=false` (sudah diatur di profil EAS `production`; `app.config.ts` membacanya). Saat mati:
daftar akun demo dan "Reset data demo" disembunyikan, `loginDemo` tidak ada, dan akun demo tidak bisa login.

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
  app/        rute expo-router saja (re-export layar dari features/)
  features/   layar per area: home, komsel, temu-firman, presensi, admin, profil, tentang, jadwal, doa, auth
  ui/         design system: token (palet logo 60/30/10) + komponen
  domain/     tipe, data contoh, logika murni (tanpa React) + unit test; validation.ts, session.ts, throttle.ts
  platform/   config (mode demo, konstanta keamanan), storage terenkripsi, kredensial, sesi, auth,
              jaringan, sync/outbox, log — semua yang menyentuh native/OS
  store/      state aplikasi (reducer murni + AppProvider), hook useApp()
assets/       ikon, splash, logo, ilustrasi Faithful Journey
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

## Batasan prototipe

Belum ada backend: data masih data contoh di perangkat dan sinkronisasi hanya menguras outbox secara lokal
(`LocalOnlySyncService`). Integrasi API, autentikasi server, RBAC server, notifikasi push, dan foto asli
adalah tahap berikutnya.
