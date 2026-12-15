// Versi ringkas hitam-putih (~21 halaman). Pakai: cd design-signoff && npm i --no-save playwright-core@1 && node print/make-bw-ringkas.mjs
import { chromium } from 'playwright-core'
const b = await chromium.launch({ channel: 'chrome' })
const p = await b.newPage()
await p.goto(new URL('../index.html', import.meta.url).href, { waitUntil: 'networkidle' })
await p.addStyleTag({ content: `
  /* Versi cetak hitam putih: tanpa latar gelap/warna penuh, teks hitam, gambar grayscale */
  html { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  img { filter: grayscale(1) contrast(1.05); }
  *, *::before, *::after { box-shadow: none !important; text-shadow: none !important; }
  body, .card, section, div, td, th, tr, table, span, li, p, figure, header, footer, nav, a, b, strong, em, code, h1, h2, h3, h4 {
    background-image: none !important;
  }
  * { color: #111 !important; border-color: #999 !important; }
  [style*="background"], .cover, .hero, .sec-head .num, .num, .badge, .pill, .tag, .chip, .phone .frame, .shots, .rule, .d, .card, th {
    background-color: #fff !important;
  }
  .phone .frame { border: 1.5px solid #111 !important; }
  th { background-color: #eee !important; }
  .sec-head .num, .num { border: 1.5px solid #111 !important; }
  .badge, .pill, .tag, .chip { border: 1px solid #555 !important; }
  .shots { border: 1px dashed #999 !important; }
  /* ---- Versi ringkas untuk cetak (~20 halaman) ---- */
  @page { size: A4; margin: 9mm; }
  body { font-size: 8.6px !important; line-height: 1.38 !important; }
  .cover { min-height: 0 !important; page-break-after: auto !important; padding: 6mm 0 2mm !important; }
  .cover .logo { width: 46px !important; height: 46px !important; }
  .cover h1 { font-size: 22px !important; margin: 2px 0 !important; }
  .cover .meta { gap: 6px !important; margin: 8px 0 !important; }
  .cover .meta > div { padding: 6px 9px !important; }
  .sec { page-break-before: auto !important; break-before: auto !important; margin-top: 10px !important; }
  #signoff { break-before: page !important; page-break-before: always !important; }
  .sec-head { margin-bottom: 6px !important; gap: 8px !important; }
  .sec-head h2 { font-size: 15px !important; }
  .sec-head .num { width: 24px !important; height: 24px !important; font-size: 12px !important; }
  .sec-head .lead { font-size: 8.5px !important; }
  h3.grp { font-size: 11px !important; margin: 8px 0 4px !important; }
  .card, .d { padding: 8px 10px !important; margin-bottom: 6px !important; border-radius: 8px !important; }
  table { font-size: 8px !important; } td, th { padding: 3px 5px !important; }
  /* Kartu layar: gambar kecil di kiri, teks dua kolom di kanan */
  .screen { display: grid !important; grid-template-columns: auto 1fr !important; grid-template-areas: "h h" "s t" !important;
    column-gap: 10px !important; padding: 7px 9px !important; margin: 0 0 6px !important; border-radius: 8px !important;
    break-inside: auto !important; page-break-inside: auto !important; }
  .screen > header { break-after: avoid !important; }
  .screen > header { grid-area: h; margin: 0 0 4px !important; padding: 0 !important; }
  .screen > header h3 { font-size: 10.5px !important; }
  .screen > header .route { font-size: 8px !important; padding: 0 4px !important; }
  .screen > .shots { grid-column: 1; grid-row: 2 / span 4; display: flex !important; flex-wrap: wrap !important; align-content: flex-start;
    gap: 3px !important; padding: 0 !important; margin: 0 !important; border: none !important; max-width: 152px; align-self: start; }
  .screen > .shots { grid-row: 2 !important; } .screen > .shots.full { grid-row: 3 / span 2 !important; }
  .screen > .cols { grid-row: 2; } .screen > .func { grid-row: 3; } .screen > .rolenote { grid-row: 4; align-self: start; }
  td code, td tt, td .mono, td:last-child { font-size: 7px !important; line-height: 1.3 !important; }
  .screen .phone { width: 48px !important; }
  .screen .phone .frame { padding: 1.5px !important; border-radius: 7px !important; }
  .screen .phone img { border-radius: 6px !important; }
  .screen .phone figcaption { font-size: 6.5px !important; margin-top: 1px !important; line-height: 1.15 !important; }
  .screen > .cols, .screen > .func, .screen > .rolenote { grid-column: 2; }
  .screen .cols { display: grid !important; grid-template-columns: 1fr 1fr !important; gap: 8px !important; margin: 0 !important; }
  .screen h4 { font-size: 7.5px !important; margin: 0 0 2px !important; letter-spacing: .04em !important; }
  .screen ul, .cols ul, .func ul { font-size: 8px !important; padding-left: 11px !important; margin: 0 !important; }
  .screen li { margin: 0 0 1px !important; }
  .func { margin-top: 4px !important; padding: 4px 7px !important; border-radius: 6px !important; break-inside: auto !important; }
  .screen .phone, .screen li { break-inside: avoid !important; }
  .rolenote { font-size: 7.8px !important; margin-top: 3px !important; padding: 3px 7px !important; }
  table.sign td { height: 52px !important; }
  #ringkasan { break-before: auto !important; page-break-before: auto !important; }
  .cover .logo { width: 60px !important; height: 60px !important; }
  #daftar .toc, #daftar [class*="grid"] { gap: 5px !important; grid-template-columns: repeat(3, 1fr) !important; }
  #daftar a, #daftar li, #daftar .card { padding: 5px 8px !important; min-height: 0 !important; font-size: 8.5px !important; }
  .card { break-inside: auto !important; }
  .sec { margin-top: 6px !important; }
  .d, .d * { font-size: 8.6px !important; line-height: 1.38 !important; } .d h3, .d h4, .d strong:first-child { font-size: 10px !important; }

`})
await p.evaluate(() => {
  // Ganti latar berwarna apa pun (termasuk gradien inline) menjadi putih, kecuali tabel header.
  for (const el of document.querySelectorAll('*')) {
    const cs = getComputedStyle(el)
    const bg = cs.backgroundColor
    el.style.setProperty('color', '#111', 'important')
    if (cs.backgroundImage && cs.backgroundImage !== 'none') el.style.setProperty('filter', 'grayscale(1)', 'important')
    if (bg && bg !== 'rgba(0, 0, 0, 0)' && bg !== 'rgb(255, 255, 255)' && el.tagName !== 'TH') el.style.setProperty('background-color', '#fff', 'important')
  }
  return Promise.all([...document.images].map(i => i.complete ? 0 : new Promise(r => { i.onload = i.onerror = r })))
})
await p.pdf({ path: new URL('../Shema-Design-SignOff-BW-Ringkas.pdf', import.meta.url).pathname, format: 'A4', printBackground: true, preferCSSPageSize: true })
await b.close()
