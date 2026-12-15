// Membuat PDF berwarna & hitam-putih 70 halaman dari index.html.
// Pakai: cd design-signoff && npm i --no-save playwright-core@1 && node print/make-pdf.mjs [--bw]
// Butuh Google Chrome terpasang (channel 'chrome').
import { chromium } from 'playwright-core'
const bw = process.argv.includes('--bw')
const out = new URL(bw ? '../Shema-Design-SignOff-BW.pdf' : '../Shema-Design-SignOff.pdf', import.meta.url).pathname
const b = await chromium.launch({ channel: 'chrome' })
const p = await b.newPage()
await p.goto(new URL('../index.html', import.meta.url).href, { waitUntil: 'networkidle' })
if (bw) {
  await p.addStyleTag({ content: `img{filter:grayscale(1) contrast(1.05)} *,*::before,*::after{box-shadow:none!important} *{color:#111!important}` })
  await p.evaluate(() => { for (const el of document.querySelectorAll('*')) { const cs = getComputedStyle(el)
    if (cs.backgroundImage !== 'none') el.style.setProperty('filter', 'grayscale(1)', 'important')
    if (cs.backgroundColor !== 'rgba(0, 0, 0, 0)' && cs.backgroundColor !== 'rgb(255, 255, 255)' && el.tagName !== 'TH') el.style.setProperty('background-color', '#fff', 'important') } })
}
await p.evaluate(() => Promise.all([...document.images].map((i) => (i.complete ? 0 : new Promise((r) => { i.onload = i.onerror = r })))))
await p.pdf({ path: out, format: 'A4', printBackground: true, scale: 0.96, margin: { top: '12mm', bottom: '12mm', left: '10mm', right: '10mm' } })
await b.close()
console.log('wrote', out)
