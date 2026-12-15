// Menangkap screenshot mobile (390x844 @2x) dari hi-fi React untuk dokumen sign-off.
// Jalankan: cd design-signoff && npm i --no-save playwright@1 && npx playwright install chromium && node capture.mjs (hi-fi dev server harus jalan di :9800)
import { chromium } from 'playwright'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const BASE = process.env.BASE || 'http://localhost:9800'
const OUT = path.join(path.dirname(fileURLToPath(import.meta.url)), 'screens')
fs.mkdirSync(OUT, { recursive: true })

const manifest = {}
const failures = []
const browser = await chromium.launch()

const KILL_ANIM = '*,*::before,*::after{animation:none!important;transition:none!important;scroll-behavior:auto!important;caret-color:transparent!important}'

async function newPage() {
  const ctx = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
    locale: 'id-ID',
  })
  await ctx.addInitScript((css) => {
    const add = () => {
      const s = document.createElement('style')
      s.textContent = css
      document.head.appendChild(s)
    }
    if (document.head) add()
    else document.addEventListener('DOMContentLoaded', add)
  }, KILL_ANIM)
  const page = await ctx.newPage()
  return { ctx, page }
}

async function settle(page, ms = 350) {
  await page.waitForLoadState('networkidle').catch(() => {})
  await page.evaluate(async () => {
    await document.fonts.ready
    await Promise.all([...document.images].map((i) => (i.complete ? 1 : new Promise((r) => { i.onload = i.onerror = r }))))
  })
  await page.waitForTimeout(ms)
}

async function go(page, url) {
  await page.goto(BASE + url)
  await settle(page)
  await page.evaluate(() => window.scrollTo(0, 0))
}

async function snap(page, name, { full = false } = {}) {
  await settle(page, 200)
  const file = path.join(OUT, `${name}.png`)
  const h = await page.evaluate(() => document.documentElement.scrollHeight)
  if (full && h > 844) {
    // Tab bar bersifat fixed: perbesar viewport sebesar tinggi halaman agar tab bar menempel di dasar halaman.
    await page.setViewportSize({ width: 390, height: Math.min(h, 12000) })
    await page.waitForTimeout(250)
    await page.evaluate(() => window.scrollTo(0, 0))
    await page.screenshot({ path: file })
    await page.setViewportSize({ width: 390, height: 844 })
    await page.waitForTimeout(150)
    await page.evaluate(() => window.scrollTo(0, 0))
  } else {
    await page.screenshot({ path: file })
  }
  manifest[name] = { full, docHeight: h }
  console.log('ok', name, full ? `(full ${h}px)` : '')
}

// Bungkus tiap langkah supaya satu kegagalan tidak menghentikan seluruh capture.
async function step(name, fn) {
  try { await fn() } catch (e) {
    failures.push({ name, error: String(e.message || e).split('\n')[0] })
    console.log('FAIL', name, String(e.message || e).split('\n')[0])
  }
}

async function closeSheet(page) {
  await page.locator('button[aria-label="Tutup"]').click()
  await page.waitForTimeout(150)
}

async function loginAs(page, name) {
  await go(page, '/login')
  await page.getByRole('button', { name: new RegExp(name) }).click()
  await page.waitForURL(BASE + '/')
  await settle(page)
}

// Viewport + fullPage untuk satu URL.
async function pageShots(page, base, url, { full = true } = {}) {
  await go(page, url)
  await snap(page, base)
  if (full) await snap(page, `${base}-full`, { full: true })
}

// ---------- ANONIM ----------
{
  const { ctx, page } = await newPage()
  await step('login', async () => { await go(page, '/login'); await snap(page, 'auth-01-login') })
  await step('login-error', async () => {
    await go(page, '/login')
    await page.getByPlaceholder('0812-3456-7890').fill('0800-0000-0000')
    await page.getByPlaceholder('demo123').fill('salah')
    await page.getByRole('button', { name: 'Masuk', exact: true }).click()
    await snap(page, 'auth-02-login-error')
  })
  await step('register', async () => { await go(page, '/register'); await snap(page, 'auth-03-register') })
  await step('register-error', async () => {
    await go(page, '/register')
    await page.getByPlaceholder('Nama sesuai KTP').fill('Calvin Tanto')
    await page.getByPlaceholder('0812-3456-7890').fill('0812-1111-2222')
    await page.getByRole('button', { name: 'Daftar', exact: true }).click()
    await snap(page, 'auth-04-register-error')
  })
  await step('register-ok', async () => {
    await go(page, '/register')
    await page.getByPlaceholder('Nama sesuai KTP').fill('Maria Susanto')
    await page.getByPlaceholder('0812-3456-7890').fill('0857-7000-1234')
    await page.getByRole('button', { name: 'Daftar', exact: true }).click()
    await page.getByText('Pendaftaran terkirim').waitFor()
    await snap(page, 'auth-05-register-sukses')
  })
  await ctx.close()
}

// ---------- ANGGOTA (Calvin Tanto) ----------
{
  const { ctx, page } = await newPage()
  await loginAs(page, 'Calvin Tanto')
  const P = 'member'
  await step('home', async () => {
    await snap(page, `${P}-01-home`)
    await snap(page, `${P}-02-home-full`, { full: true })
  })
  await step('notif', async () => { await page.locator('button[aria-label="Notifikasi"]').click(); await snap(page, `${P}-03-home-notifikasi`); await closeSheet(page) })
  await step('streak', async () => { await page.locator('button[aria-label="Streak kehadiran komsel"]').click(); await snap(page, `${P}-04-home-streak`); await closeSheet(page) })
  await step('exit', async () => { await page.locator('button[aria-label="Keluar aplikasi"]').click(); await snap(page, `${P}-05-home-keluar`); await closeSheet(page) })
  const journeys = ['rooted', 'branching', 'growing', 'fruitful']
  for (let i = 0; i < journeys.length; i++) {
    await step(`journey-${journeys[i]}`, async () => {
      await page.locator('.journey-carousel > button').nth(i).click()
      await snap(page, `${P}-06-journey-${journeys[i]}`)
      await closeSheet(page)
    })
  }
  await step('journey-carousel-scrolled', async () => {
    await page.locator('.journey-carousel').scrollIntoViewIfNeeded()
    await page.locator('.journey-carousel').evaluate((el) => { el.scrollLeft = 9999 })
    await page.locator('.journey-carousel').evaluate((el) => el.scrollIntoView({ block: 'center' }))
    await snap(page, `${P}-06-journey-carousel-geser`)
  })
  await step('announcement', async () => {
    await page.locator('button:has(p.line-clamp-2)').nth(1).click()
    await snap(page, `${P}-07-pengumuman-sheet`)
    await closeSheet(page)
  })
  await step('qa', async () => {
    await page.locator('#qa summary').first().click()
    await page.locator('#qa').scrollIntoViewIfNeeded()
    await page.locator('#qa').evaluate((el) => el.scrollIntoView({ block: 'center' }))
    await snap(page, `${P}-08-home-qa`)
  })

  // Program CG
  await step('komsel', async () => {
    await go(page, '/komsel')
    await snap(page, `${P}-10-komsel`)
    await snap(page, `${P}-10-komsel-full`, { full: true })
  })
  for (const [i, id] of ['info', 'jobdesk', 'anggota', 'kehadiran', 'pertumbuhan', 'materi'].entries()) {
    await step(`komsel-${id}`, async () => {
      await go(page, `/komsel?tab=${id}`)
      await snap(page, `${P}-11-komsel-${id}`)
    })
  }
  await step('komsel-materi-open', async () => {
    await go(page, '/komsel?tab=materi')
    await page.locator('details summary').first().click()
    await snap(page, `${P}-11-komsel-materi-terbuka`)
  })
  await step('komsel-tap-icon', async () => {
    await go(page, '/komsel')
    await page.getByRole('button', { name: 'Anggota' }).click()
    await page.waitForTimeout(250)
    await snap(page, `${P}-11-komsel-anggota-via-ketuk`)
  })

  // Temu Firman
  await step('temu-firman', async () => {
    await go(page, '/temu-firman')
    await snap(page, `${P}-20-temu-firman`)
    await snap(page, `${P}-20-temu-firman-full`, { full: true })
  })
  await step('temu-firman-end', async () => {
    await go(page, '/temu-firman')
    await page.getByText('Penuntun Doa').first().scrollIntoViewIfNeeded()
    await page.evaluate(() => {
      const b = [...document.querySelectorAll('button')].find((x) => /selesai saat teduh|Baca sampai selesai/i.test(x.textContent))
      b?.scrollIntoView({ block: 'center' })
    })
    await page.waitForTimeout(300)
    await snap(page, `${P}-21-temu-firman-akhir`)
  })
  await step('renungan-lalu', async () => {
    await go(page, '/temu-firman')
    await page.locator('main button:has(svg.lucide-chevron-right)').first().click()
    await snap(page, `${P}-22-renungan-sebelumnya-sheet`)
    await page.locator('.overflow-y-auto').last().evaluate((el) => { el.scrollTop = el.scrollHeight })
    await page.waitForTimeout(200)
    await snap(page, `${P}-22-renungan-sebelumnya-sheet-akhir`)
    await closeSheet(page)
  })

  // Profil, Pengaturan, Tentang, Presensi
  await step('profil', async () => {
    await go(page, '/profil')
    await snap(page, `${P}-30-profil`)
    await snap(page, `${P}-30-profil-full`, { full: true })
    await page.locator('button[aria-label="Lihat informasi lengkap"]').click()
    await snap(page, `${P}-31-profil-info-lengkap`)
    await snap(page, `${P}-31-profil-info-lengkap-full`, { full: true })
  })
  await step('pengaturan', async () => {
    await go(page, '/pengaturan')
    await snap(page, `${P}-40-pengaturan`)
    await snap(page, `${P}-40-pengaturan-full`, { full: true })
  })
  await step('pengaturan-validasi', async () => {
    await go(page, '/pengaturan')
    const pw = page.locator('input[type="password"]')
    await pw.nth(0).fill('demo123')
    await pw.nth(1).fill('rahasia1')
    await pw.nth(2).fill('berbeda2')
    await page.getByRole('button', { name: 'Ubah kode sandi' }).click()
    await page.getByText('tidak sama').scrollIntoViewIfNeeded()
    await page.evaluate(() => document.querySelector('input[type="password"]').scrollIntoView({ block: 'start' }))
    await snap(page, `${P}-41-pengaturan-validasi-sandi`)
  })
  await step('pengaturan-font', async () => {
    await go(page, '/pengaturan')
    await page.getByRole('button', { name: 'Besar', exact: true }).click()
    await page.evaluate(() => [...document.querySelectorAll('h2')].find((h) => /Ukuran Font/.test(h.textContent))?.scrollIntoView({ block: 'center' }))
    await snap(page, `${P}-42-pengaturan-font-besar`)
    await page.getByRole('button', { name: 'Normal', exact: true }).click()
  })
  await step('tentang', async () => {
    await go(page, '/tentang')
    await snap(page, `${P}-50-tentang`)
    await snap(page, `${P}-50-tentang-full`, { full: true })
  })
  await step('presensi', async () => {
    await go(page, '/presensi')
    await snap(page, `${P}-60-presensi`)
    await snap(page, `${P}-60-presensi-full`, { full: true })
  })
  await step('presensi-ok', async () => {
    await go(page, '/presensi')
    await page.locator('select').selectOption({ index: 1 })
    await page.getByPlaceholder('Ibadah pukul 07.00, dst.').fill('Ibadah pukul 07.00')
    await page.getByRole('button', { name: 'Tandai Hadir' }).click()
    await page.getByText('Presensi tercatat').waitFor()
    await snap(page, `${P}-61-presensi-tercatat`)
  })
  await ctx.close()
}

// ---------- LEADER (Andra Wijaya) ----------
{
  const { ctx, page } = await newPage()
  await loginAs(page, 'Andra Wijaya')
  const P = 'leader'
  await step('home', async () => {
    await snap(page, `${P}-01-home`)
    await snap(page, `${P}-02-home-full`, { full: true })
  })
  await step('notif', async () => { await page.locator('button[aria-label="Notifikasi"]').click(); await snap(page, `${P}-03-home-notifikasi`); await closeSheet(page) })
  await step('komsel-kehadiran', async () => {
    await go(page, '/komsel?tab=kehadiran')
    await snap(page, `${P}-10-komsel-kehadiran-editable`)
  })
  const tabs = ['peserta', 'kehadiran', 'profil', 'statistik', 'pengajuan', 'presensi', 'jadwal', 'khusus']
  for (const [i, t] of tabs.entries()) {
    await step(`admin-${t}`, async () => {
      await go(page, `/admin?tab=${t}`)
      await snap(page, `${P}-2${i}-admin-${t}`)
      await snap(page, `${P}-2${i}-admin-${t}-full`, { full: true })
    })
  }
  await step('admin-peserta-detail', async () => {
    await go(page, '/admin?tab=peserta')
    const d = page.locator('details summary').first()
    await d.scrollIntoViewIfNeeded()
    await page.locator('details summary').nth(1).click()
    await page.locator('details summary').nth(1).evaluate((el) => el.scrollIntoView({ block: 'center' }))
    await snap(page, `${P}-30-admin-peserta-detail`)
  })
  await step('jadwal', async () => {
    await go(page, '/jadwal')
    await snap(page, `${P}-40-jadwal`)
    await snap(page, `${P}-40-jadwal-full`, { full: true })
  })
  await ctx.close()
}

// ---------- SUPER ADMIN ----------
{
  const { ctx, page } = await newPage()
  await loginAs(page, 'Pdt. Budi Santoso')
  const P = 'superadmin'
  await step('home', async () => {
    await snap(page, `${P}-01-home`)
    await snap(page, `${P}-02-home-full`, { full: true })
  })
  await step('notif', async () => { await page.locator('button[aria-label="Notifikasi"]').click(); await snap(page, `${P}-03-home-notifikasi`); await closeSheet(page) })
  const tabs = ['renungan', 'komsel', 'peserta', 'user', 'pengajuan', 'rekap', 'event', 'coaching']
  for (const [i, t] of tabs.entries()) {
    await step(`admin-${t}`, async () => {
      await go(page, `/admin?tab=${t}`)
      await snap(page, `${P}-2${i}-admin-${t}`)
      await snap(page, `${P}-2${i}-admin-${t}-full`, { full: true })
    })
  }
  await step('doa', async () => {
    await go(page, '/doa')
    await snap(page, `${P}-40-doa`)
    await snap(page, `${P}-40-doa-full`, { full: true })
    await page.getByRole('button', { name: /Tambah/ }).click()
    await snap(page, `${P}-41-doa-form`)
  })
  await ctx.close()
}

// ---------- COACH ----------
{
  const { ctx, page } = await newPage()
  await loginAs(page, 'Pdt. Yohanes Setiawan')
  const P = 'coach'
  await step('home', async () => {
    await snap(page, `${P}-01-home`)
    await snap(page, `${P}-02-home-full`, { full: true })
  })
  await step('temu-firman', async () => {
    await go(page, '/temu-firman')
    await snap(page, `${P}-30-temu-firman`)
    await page.evaluate(() => {
      const b = [...document.querySelectorAll('button')].find((x) => /Baca sampai selesai|Tandai Selesai Saat Teduh/i.test(x.textContent))
      b?.scrollIntoView({ block: 'center' })
    })
    await page.waitForTimeout(300)
    await snap(page, `${P}-31-temu-firman-terbuka-tandai`)
  })
  const tabs = ['cg', 'jadwal', 'statistik']
  for (const [i, t] of tabs.entries()) {
    await step(`admin-${t}`, async () => {
      await go(page, `/admin?tab=${t}`)
      await snap(page, `${P}-2${i}-admin-${t}`)
      await snap(page, `${P}-2${i}-admin-${t}-full`, { full: true })
    })
  }
  await ctx.close()
}

await browser.close()
fs.writeFileSync(path.join(OUT, '_manifest.json'), JSON.stringify({ manifest, failures }, null, 2))
console.log('\nSelesai.', Object.keys(manifest).length, 'gambar;', failures.length, 'kegagalan')
failures.forEach((f) => console.log(' -', f.name, ':', f.error))
