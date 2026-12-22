# HANDOVER — Shema Care Group (GKI Gejayan)

> Dokumen serah terima untuk agent/engineer berikutnya. Ditulis 15 Desember 2026.
> Baca ini dulu, lalu `prd.md` (apa produknya + Decision Log) dan `changes.md` (riwayat, terbaru di atas).
> Semua yang dibahas dengan pemilik produk sampai tanggal ini tercatat di sini.

---

## 0. Ringkasan 30 detik

- **Produk:** aplikasi Care Group (komsel) GKI Gejayan, merek **Shema**, untuk Tim Sumber Daya Aktifis (SDA).
  4 peran: **Anggota** (`jemaat`), **Ketua Komsel / Leader** (`admin`), **Coach** (`coach`), **Super Admin** (`super_admin`).
- **Backend API ada di `backend/`** (Node.js + Fastify 5 + Prisma 6 + MySQL + TypeScript + Zod, 21 Des 2026) — arsitektur routes → controllers → services → repositories, auth JWT + refresh token, RBAC server, audit log, seed data demo. **Frontend web & mobile belum diintegrasikan** ke API ini; keduanya masih memakai mock lokal (localStorage/SQLite). Detail: `backend/README.md`, Decision Log #25. Tanggal "hari ini" dikunci **2026-08-13** (frontend, dan contoh `APP_TODAY` backend) agar data konsisten.
- **Yang live (Vercel, dari branch `main`):**
  - https://caregroup.vercel.app/ → **hi-fi React** (`hifi/`) — tampilan mobile-app di browser.
  - https://caregroup.vercel.app/lofi/ → **lo-fi** (`src/`) — prototipe awal yang sudah disetujui klien.
- **Arah berikutnya:** aplikasi mobile **React Native / Expo** di `mobile/` — kode selesai & lulus semua pemeriksaan otomatis, **belum pernah jalan di perangkat** (lihat §5 Blocker).
- **Dokumen untuk klien:** `design-signoff/` (PDF sign-off berwarna, hitam-putih, dan versi ringkas 21 halaman untuk dicetak).

---

## 1. Peta repositori

```
CareGroup/                     repo github.com/sandmanz26/caregroup (branch main)
├── HANDOVER.md                dokumen ini
├── prd.md                     PRD + Decision Log (#1–#24)  ← sumber kebenaran produk
├── changes.md                 log perubahan, terbaru di atas
├── README.md
├── src/                       LO-FI (React 19 + Vite + Tailwind v4) → disajikan di /lofi/
├── public/                    aset lo-fi (logo-shema.png, journey/*.svg)
├── hifi/                      HI-FI React (app Vite terpisah, package.json sendiri) → URL utama
├── mobile/                    APLIKASI MOBILE React Native / Expo SDK 58 (belum di-deploy)
├── backend/                   API backend: Node.js + Fastify 5 + Prisma 6 (MySQL) + TS + Zod
│   ├── src/{routes,modules,controllers,services,repositories,domain,lib,plugins}
│   ├── prisma/                schema (24 model) + migrasi + seed.ts data demo
│   ├── tests/                 unit test Vitest (25 test)
│   ├── scripts/smoke.ts       uji integrasi 83 request (butuh DB ter-seed)
│   └── README.md              arsitektur, env, daftar endpoint, cara menjalankan
├── full_design/               mock statis hi-fi v1/v2 (arsip, jangan diubah)
├── full_design_v3/            mock statis hi-fi v3.x (HTML, dihasilkan oleh tools/hifi-v3)
├── tools/
│   ├── hifi-v3/               generator full_design_v3 dari data src/ (bash tools/hifi-v3/build.sh)
│   └── serve-dist.mjs         server lokal untuk menguji dist/ dengan aturan rewrite seperti Vercel
├── design-signoff/            dokumen design sign-off (HTML + screenshot + PDF)
├── vercel.json                build & rewrite Vercel
├── vite.config.js             lo-fi, base '/lofi/'
└── .claude/launch.json        server preview (lihat §6)
```

### Cara build & deploy web (Vercel)
- `npm run build` di root = `npm --prefix hifi ci && npm --prefix hifi run build` (→ `dist/`) **lalu** `vite build --outDir dist/lofi` (lo-fi).
- `vercel.json`: `outputDirectory: dist`, rewrite SPA `/lofi/:path*` → `/lofi/index.html` dan `/:path*` → `/index.html`.
- Lo-fi memakai `base: '/lofi/'`, `BrowserRouter basename` dari `import.meta.env.BASE_URL`, dan path aset `${import.meta.env.BASE_URL}logo-shema.png` / `journey/*.svg`.
- Push ke `main` = Vercel otomatis build & deploy.
- `npm run build:lofi` = build lo-fi saja.
- Lo-fi dan hi-fi **satu domain → berbagi `localStorage`** (kunci `cg_*`): sesi login & data mock sama di keduanya.

---

## 2. Proses kerja yang WAJIB diikuti (permintaan tetap pemilik produk)

1. **Setiap perubahan dicatat di `changes.md` (entri baru di atas) DAN `prd.md`.**
2. **Setiap permintaan baru dicek dulu terhadap `prd.md`.** Kalau bertabrakan dengan keputusan lama, **sampaikan bentroknya** ke pemilik produk dan catat di Decision Log — jangan diam-diam menimpa.
3. **Commit/push hanya kalau diminta** ("commit dan push"). Pesan commit diakhiri baris `Co-Authored-By` sesuai instruksi sistem.
4. Bahasa komunikasi dengan pemilik produk: **Bahasa Indonesia**, ringkas, sebutkan apa yang sudah diverifikasi dan apa yang belum.
5. Pemilik produk suka memakai **sub-agent (model Sonnet)** untuk pekerjaan besar (screenshot, dokumen, audit).
6. Untuk melihat hasil web, pemilik produk sering minta "re run server" → jalankan server preview yang sesuai (§6).

---

## 3. Status per bagian

### 3.1 Lo-fi `src/` — STABIL, disetujui klien
- Semua fitur PRD termasuk revisi PPTX v3 (13 butir, Decision #19): Temu Firman, Faithful Journey, streak ikon akar, ikon keluar, Pengaturan (profil/kata sandi/ukuran font), Jobdesk Pengurus CG, pindah CG via Leader → Admin, Q&A, Rekap Pelayanan, Presensi bidang baru.
- Tidak ada pekerjaan tertunda. Jangan ubah tanpa permintaan.

### 3.2 Hi-fi React `hifi/` — LIVE di URL utama
- Salinan logika/rute/data `src/` + tampilan baru palet logo (Decision #20–#23).
- Pola aplikasi mobile: selalu selebar ponsel; di layar ≥768px tampil di **bingkai ponsel** (`hifi/src/components/DeviceFrame.jsx`); di HP penuh layar.
- **Tab bar 5 menu**: Anggota = Home · Care Group · Firman · Presensi · Profil; peran lain = Home · Care Group · Firman · Admin · Profil. Jadwal, Doa, Pengaturan, Tentang, Presensi (non-anggota) = layar bertumpuk dengan nav bar "‹ Kembali" (`hifi/src/components/AppShell.jsx`).
- **Perubahan belum di-commit sebelum handover ini (ikut di-commit sekarang):** Pengumuman jadi baris daftar mobile, Contact Us pakai `ContactRow` (tombol telepon bulat), form satu kolom + `select` rata kiri (`hifi/src/pages/Home.jsx`, `hifi/src/components/ui.jsx`, `hifi/src/index.css`).
- Dev: `npm --prefix hifi run dev -- --port 9800` (launch `hifi-dev`).
- Catatan teknis: animasi `.page-enter` harus `fill-mode: backwards` — kalau `both`, `transform` mengurung bottom sheet `position: fixed`.

### 3.3 Mock statis `full_design_v3/` — ARSIP
- Dihasilkan `bash tools/hifi-v3/build.sh` dari data `src/` (angka streak/tier/rekap dihitung, bukan diketik).
- v3.2 menampilkan layar dalam bingkai ponsel. Tidak dipakai lagi sejak hi-fi React live.

### 3.4 Dokumen sign-off `design-signoff/` — SELESAI (versi web)
- `index.html` + `screens/*.png` (390×844 @2x dari hi-fi React; `*-full.png` halaman penuh, `*-pN.png` potongan "Bagian i dari N").
- PDF:
  - `Shema-Design-SignOff.pdf` — berwarna, 70 hlm.
  - `Shema-Design-SignOff-BW.pdf` — hitam-putih, 70 hlm.
  - `Shema-Design-SignOff-BW-Ringkas.pdf` — hitam-putih ringkas **21 hlm untuk dicetak** (versi yang diminta terakhir).
- Isi: sampul, daftar isi, ringkasan fungsional per peran, **matriks hak akses**, fondasi desain, tiap layar (Tujuan & isi, **Interaksi**, **Fungsi & aturan bisnis**, perbedaan peran), **Keputusan terbuka a–e**, **Temuan 1–10**, **lembar tanda tangan hanya 2 pihak: Tim SDA GKI Gejayan (klien) dan Developer** (Product Designer sengaja dihapus atas permintaan).
- Membuat ulang: lihat `design-signoff/print/` (`make-pdf.mjs [--bw]`, `make-bw-ringkas.mjs`) dan `design-signoff/capture.mjs` (screenshot; butuh hi-fi di :9800). Butuh `playwright-core` + Google Chrome (`--no-save`, jangan masuk package.json).
- **Belum ada versi sign-off untuk aplikasi mobile** — baru bisa setelah `mobile/` jalan di perangkat.

### 3.5 Aplikasi mobile `mobile/` — KODE SELESAI, BELUM JALAN DI PERANGKAT
Detail di `mobile/README.md`, `mobile/SECURITY.md`, `mobile/src/features/README.md`, `mobile/AGENTS.md`.

**Stack:** Expo SDK **58.1.2**, React Native **0.88.2**, React **19.3.0**, TypeScript **~6.0.3** strict (`noUncheckedIndexedAccess`), expo-router (typed routes), **NativeTabs** (`expo-router/native-tabs`, tab bar native iOS/Android), reanimated 4 + worklets, expo-sqlite (**SQLCipher**), expo-secure-store, expo-crypto, expo-network, expo-screen-capture, expo-clipboard, expo-image, lucide-react-native, Plus Jakarta Sans.

**Struktur `mobile/src/`:**
- `app/` — rute expo-router saja (re-export layar dari `features/`). `(auth)/login|register`, `(app)/(tabs)/index|komsel|temu-firman|presensi|admin|profil`, `(app)/pengaturan|tentang|jadwal|doa|presensi-pelayanan`. Root `_layout.tsx`: font, `Stack.Protected` (login vs app), `ErrorBoundary`, splash timeout 8 s.
- `features/` — layar per area (home, komsel, temu-firman, presensi, admin{leader,super,coach}, profil, tentang, jadwal, doa, auth, shared{FaithfulJourney, attendance, RequireRole, ErrorFallback}).
- `ui/` — design system: `theme.ts` (token palet logo 60/30/10, satu warna = satu fungsi), Text, Button, IconButton, Card/Section, ListRow/List, Sheet (iOS pageSheet native), TextField, SelectField<T>, ChipTabs, Segmented, RadioCard, ProgressBar, Stepper, EmptyState, Notice, OneTimeSecret, OfflineBanner, PressableScale.
- `domain/` — tipe, seed (port 1:1 data lo-fi), logika murni (date manual tanpa Intl, attendance, tiers, reading, pelayanan, journey, notifications, stats, access/ROUTE_ROLES, validation) + unit test.
- `store/` — reducer murni + `AppProvider`/`useApp()` (nama aksi sama dengan `AppContext.jsx` web). Persistensi terenkripsi, `SCHEMA_VERSION = 3` dengan migrasi.
- `platform/` — storage (SQLCipher, kunci 256-bit di SecureStore `WHEN_UNLOCKED_THIS_DEVICE_ONLY`), credentials (hash SHA-256 + salt + iterasi + pepper — **pengganti sementara**), session (SecureStore, idle 30 mnt, max 30 hari), auth (throttle 5× salah → kunci 60 s, persist), network (`useOnline`), sync (outbox persist + `SyncService` kontrak, kini `LocalOnlySyncService`), config (`DEMO_MODE`, konstanta keamanan), log (no-op di produksi), clipboard, actions (tel/Share yang aman offline).

**Pemeriksaan (terakhir dijalankan, semuanya lulus):** `npm run typecheck`, `npx eslint .`, `npm test` (**11 suite, 174 test**), `npx expo-doctor` (20/20).

**Akun demo** (demo mode): Calvin Tanto — Anggota (0812-1111-2222), Andra Wijaya — Ketua Komsel (0812-3456-7890), Pdt. Budi Santoso — Super Admin (0812-9999-0000), Pdt. Yohanes Setiawan — Coach (0812-8888-3333). Sandi seed `demo123` (disimpan sebagai hash). Tombol demo di Login memanggil `loginDemo(userId)`.

**Demo mode:** `app.json` `extra.demoMode: true`; `app.config.ts` membaca `SHEMA_DEMO_MODE` (profil EAS `production` = `false` → daftar demo, `loginDemo`, dan "Reset data demo" hilang).

**Fitur keamanan yang sudah ada:** enkripsi at-rest, backup Android mati (`allowBackup: false`), sandi hanya hash, sandi sementara via `OneTimeSecret` (tersamar, salin, hapus otomatis 60 s + clipboard), sesi & idle timeout, throttle login, pesan error generik, validasi & batas panjang input, normalisasi nomor (+62/62/0), penjaga rute per peran (`RequireRole`, `domain/logic/access.ts`), privacy shield app switcher + FLAG_SECURE Android (non-demo), pokok doa anonim (default), izin Android tak terpakai diblok, tanpa log PII.

**Offline:** banner offline, semua data lokal, perubahan masuk outbox, jumlah tertunda di Pengaturan, tel/Share memberi pesan bila gagal.

---

## 4. Keputusan & asumsi yang masih menunggu konfirmasi klien

Tercantum juga di PDF sign-off bagian "Keputusan terbuka" dan di `prd.md` Decision Log.

| # | Hal | Status / asumsi saat ini |
|---|---|---|
| a | **Navigasi 5 tab** (hi-fi & mobile) vs lo-fi sampai 8 menu | Dipakai 5 tab; Jadwal/Doa/Presensi(non-anggota) lewat ikon Home. Decision #21/#23 |
| b | **Streak ikon akar** padahal yang dihitung kehadiran komsel | Dipertahankan; perlu konfirmasi. Decision #19(e) |
| c | Foto/ilustrasi | Masih placeholder (picsum di web, placeholder di mobile) |
| d | Data mock / tahap integrasi server | Belum ada backend |
| e | **Jalan masuk Jadwal & Doa untuk Anggota** | Anggota tidak punya akses Doa & Jadwal; Leader tidak punya Doa (sesuai PRD lama). Perlu keputusan |
| — | Daftar Presensi (bidang gereja) ≠ daftar Ajukan Pelayanan (peran SDA) | Dua daftar berbeda; Decision #19(b) |
| — | Ambang tingkat Faithful Journey | Pakai ambang lama; Decision #19(d) |
| — | Teks "Bertumbuh = kehadiran CG + Temu Firman" | Kode hanya menghitung kehadiran CG (Temuan 8) |
| — | Tab Super Admin "Renungan" sebenarnya menambah **Materi CG** | Di mobile sudah diganti label "Materi CG"; web belum (Temuan 6) |

**Temuan kualitas (PDF sign-off, Temuan 1–10)** yang belum diperbaiki di **web hi-fi** (sebagian sudah diperbaiki di mobile):
1. Sapaan "Selamat pagi, **Pdt.**" untuk Super Admin/Coach (mobile: sudah `greetingName`).
2. Footer Profil "v0.3 (prototype)" (mobile: versi dari expo-constants).
3. "Kata Sandi" vs "Kode Sandi" (mobile: seragam "Kata sandi"; web & lo-fi belum).
4. Target sentuh <44pt di beberapa tombol web (mobile: sudah ≥44).
5. Keluar dari Profil tanpa konfirmasi (mobile: sudah pakai sheet konfirmasi).
6. Tab "Renungan" = materi CG (lihat atas).
7. Bagikan tanpa konfirmasi; audio hanya label.
8. Teks Bertumbuh vs perhitungan.
9. "Sudah didoakan" per perangkat, bukan per akun.
10. Beranting menghitung tanggal, bukan orang (dua orang di hari sama = 1).

Celah prototipe lain: tahap "Member Care Group" tidak naik otomatis setelah 4 kali hadir; tanggal Shema Growth tidak bisa diisi dari UI; CG baru di web tidak dapat kode KKNN (mobile: dapat); edit pertemuan tidak memperbarui entri Jadwal otomatis.

---

## 5. BLOCKER saat ini (mobile belum bisa dijalankan)

1. **iOS — Xcode terlalu lama.** Mac ini Xcode **26.2**; Expo SDK 58 (`expo-modules-jsi@58.0.24`, sudah versi terbaru SDK 58) butuh Xcode **≥ 26.4**. Gejala: `JavaScriptObject.swift:946: error: sending 'slot' risks causing data races`.
   - Sudah dicoba & **dibatalkan**: (1) plugin Podfile `SWIFT_VERSION=5` — tidak berpengaruh karena modul dibangun lewat SwiftPM tersendiri (`scripts/build-xcframework.sh`, `swiftLanguageModes: [.v6]`); (2) patch-package ke `.v5` — memunculkan error lain (kode memang butuh Swift 6). Tidak ada patch/plugin tersisa di repo.
   - **Solusi:** pemilik produk update Xcode via App Store (butuh Apple ID & sandi Mac — agent tidak bisa).
2. **Android — jaringan memblokir Gradle & Maven.** `services.gradle.org`, `downloads.gradle.org`, `plugins.gradle.org`, `repo.maven.apache.org` tidak terjangkau (curl 000 / NoRouteToHost); `dl.google.com` bisa. Java DNS normal.
   - Emulator siap: AVD `Medium_Phone_API_35`. JDK: pakai JBR Android Studio → `export JAVA_HOME="/Applications/Android Studio.app/Contents/jbr/Contents/Home"` (Mac tidak punya Java sendiri). `ANDROID_HOME=$HOME/Library/Android/sdk`.
   - **Solusi:** buka blokir domain tersebut (firewall/VPN/filter jaringan) atau build di jaringan lain.
3. **Alternatif:** EAS Build cloud (`mobile/eas.json` sudah ada profil development/preview/production) — butuh akun Expo; login/pembuatan akun harus dilakukan pemilik produk.

**Catatan lingkungan penting:**
- CocoaPods gagal tanpa locale UTF-8 → selalu `export LANG=en_US.UTF-8 LC_ALL=en_US.UTF-8` sebelum `expo run:ios`/`pod install`.
- Sandbox terminal agent memblokir jaringan untuk proses non-npm (Gradle); butuh menjalankan tanpa sandbox.
- `npx expo install` sering kena ERESOLVE peer (`react-dom`) → pakai `npx expo install <pkg> -- --legacy-peer-deps`.
- Parent repo punya `node_modules` dengan React 19.2.8 (web). `mobile/metro.config.js` hanya me-resolve `mobile/node_modules` (blockList parent; jangan pakai `disableHierarchicalLookup`, expo-doctor menolak). `react-dom` dipasang lokal di mobile untuk menghindari React ganda.
- `mobile/ios` dan `mobile/android` adalah hasil generate (CNG) dan di-`.gitignore`. Jangan edit manual; konfigurasi lewat `app.json`/config plugin. Setelah menambah modul native: `npx expo prebuild --clean`.
- Simulator yang dipakai: iPhone 17 (`FC722661-0852-47D8-9FBD-64CF4A2F86AC`).

---

## 6. Server preview (`.claude/launch.json`)

| Nama | Port | Isi |
|---|---|---|
| `caregroup-dev` | 9500 | lo-fi dev (kini di `http://localhost:9500/lofi/`) |
| `full-design-static` | 9600 | `full_design/` (arsip v1/v2) |
| `full-design-v3-static` | 9700 | `full_design_v3/` |
| `hifi-dev` | 9800 | hi-fi React (dipakai untuk screenshot sign-off) |
| `prod-preview` | 9900 | `node tools/serve-dist.mjs` — hasil `npm run build` dengan aturan rewrite Vercel |

---

## 7. Langkah berikutnya yang disarankan (urut)

1. Setelah Xcode di-update / jaringan dibuka: `cd mobile && npx expo prebuild --clean && npx expo run:ios` (atau `run:android`), uji **setiap layar 4 peran**, keyboard, sheet, enkripsi SQLCipher, FLAG_SECURE, idle timeout, offline banner. Perbaiki temuan visual.
2. Buat **dokumen sign-off versi mobile** (screenshot dari aplikasi native), format sama dengan `design-signoff/` (termasuk versi ringkas hitam-putih ~20 halaman).
3. Minta keputusan klien untuk butir a–e (§4) via lembar persetujuan.
4. Perbaiki Temuan 1–10 di web hi-fi bila klien masih memakai web sebagai acuan.
5. **Backend** (wajib sebelum data jemaat asli masuk): auth server (argon2id/bcrypt), **RBAC ditegakkan di server** (penjaga di aplikasi hanya UX), audit log, TLS (+ opsi certificate pinning), retensi & penghapusan data sesuai **UU PDP No. 27/2022**, persetujuan untuk pokok doa. Sambungkan `SyncService` (`push`/`pull`) di `mobile/src/platform/sync.ts`. Rincian: `mobile/SECURITY.md`.
6. Rilis: akun EAS, `eas build --profile production`, submit store; pertimbangkan `expo-updates` (channel sengaja dihapus dari `eas.json` sampai ada akun).

---

## 8. Riwayat singkat (lihat `changes.md` untuk detail)

- Agu–Sep 2026: lo-fi multi-peran, Coach, logo asli, hi-fi exploration (`full_design/`).
- Okt 2026: PPTX revisi sub menu (v3) → mock v3 → diterapkan di lo-fi; hi-fi v3.1 palet logo; hi-fi React `hifi/`; URL utama = hi-fi, lo-fi ke `/lofi/`; hi-fi terasa mobile app (5 tab, bingkai ponsel).
- Des 2026: perbaikan Pengumuman/Contact Us/form; dokumen sign-off (70 hlm, BW, ringkas 21 hlm, 2 penanda tangan); mobile Expo dibangun dari nol (4 peran, native tabs), pengerasan keamanan + offline, audit & perbaikannya; build perangkat terblokir (§5).
