import { chromium } from 'playwright'

const BASE = process.argv[2] ?? 'http://localhost:5173'
const OUT = process.argv[3] ?? '.impeccable/review'
const NAME = process.argv[4] ?? `shoot-${Date.now().toString(36)}`

const browser = await chromium.launch()
const errors = []

async function page(ctx) {
  const p = await ctx.newPage()
  p.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()) })
  p.on('pageerror', (e) => errors.push(String(e)))
  return p
}

// ---- Desktop -------------------------------------------------------------
const desk = await browser.newContext({ viewport: { width: 1440, height: 950 }, deviceScaleFactor: 2 })
const d = await page(desk)

await d.goto(BASE, { waitUntil: 'networkidle' })
await d.waitForTimeout(600)
await d.screenshot({ path: `${OUT}/landing-desktop.png` })

// Create a calendar
await d.fill('#calendar-name', NAME)
await d.waitForTimeout(150)
await d.screenshot({ path: `${OUT}/landing-typed.png` })
await d.click('button[type=submit]')
await d.waitForURL(/\/[23456789abcdefghjkmnpqrstvwxyz]{10}$/, { timeout: 15000 })
await d.waitForSelector('table.grid', { timeout: 15000 })
await d.waitForTimeout(700)
await d.screenshot({ path: `${OUT}/board-empty-desktop.png` })

// Fill three days with real-looking content
const rows = d.locator('tr.day-row')
const seed = [
  ['Sticky Note Teaser', 'Andres'],
  ['Walking in Front Teaser', 'Ranya'],
  ['Basic Pitch', 'Karthik'],
  ['Summer over soon: 5 things you can do as a founder', 'Karthik + Ranya'],
]
for (let i = 0; i < seed.length; i++) {
  const row = rows.nth(i + 1)
  // The row's other cells don't exist until the post does, so commit the title
  // first and wait for the insert to come back.
  await row.locator('.cell-input--post').fill(seed[i][0])
  await d.locator('.masthead__title').click()
  await row.locator('.cell--person .cell-input').waitFor({ timeout: 15000 })
  await row.locator('.cell--person .cell-input').fill(seed[i][1])
  await d.locator('.masthead__title').click()
  await d.waitForTimeout(350)
}

// A script link on row 2
await rows.nth(2).hover()
await rows.nth(2).locator('.link-add').click()
await d.fill('.cell-input--link', 'https://docs.google.com/document/d/abc123/edit')
await d.keyboard.press('Enter')
await d.waitForTimeout(400)

// Deadlines: overdue, due today, done
async function setFinish(i, iso, done) {
  const row = rows.nth(i)
  await row.hover()
  await row.locator('.finish-trigger').click()
  await row.locator('input[type=date]').fill(iso)
  // Never press Enter here: showPicker() has the native calendar open and Enter
  // commits whatever day it has highlighted (today), not what we just filled.
  await d.locator('.masthead__title').click()
  await d.waitForTimeout(350)
  if (done) { await row.hover(); await row.locator('.done-box').click(); await d.waitForTimeout(300) }
}
const iso = (off) => { const t = new Date(); t.setDate(t.getDate() + off); return t.toISOString().slice(0, 10) }
await setFinish(1, iso(-2), false)
await setFinish(2, iso(0), false)
await setFinish(3, iso(1), false)
await setFinish(4, iso(5), true)

// A week theme
await d.locator('.week-caption').first().hover()
await d.locator('.week-note').first().click()
await d.fill('.week-note__input', 'Teasers, nostalgia bait')
await d.keyboard.press('Enter')
await d.waitForTimeout(500)

await d.mouse.move(1400, 40)
await d.waitForTimeout(400)
await d.screenshot({ path: `${OUT}/desktop.png` })
await d.screenshot({ path: `${OUT}/desktop-full.png`, fullPage: true })

// Hover state on a filled row
await rows.nth(2).hover()
await d.waitForTimeout(300)
await d.screenshot({ path: `${OUT}/desktop-hover.png`, clip: { x: 100, y: 250, width: 1240, height: 380 } })

// Mid-drag
const grip = rows.nth(1).locator('.day-grip')
await rows.nth(1).hover()
const gb = await grip.boundingBox()
const target = await rows.nth(5).boundingBox()
await d.mouse.move(gb.x + gb.width / 2, gb.y + gb.height / 2)
await d.mouse.down()
await d.mouse.move(gb.x + 60, gb.y + 40, { steps: 8 })
await d.mouse.move(target.x + 300, target.y + target.height / 2, { steps: 12 })
await d.waitForTimeout(250)
await d.screenshot({ path: `${OUT}/desktop-dragging.png` })
await d.mouse.up()
await d.waitForTimeout(300)
await d.screenshot({ path: `${OUT}/desktop-dropped.png` })
await d.waitForTimeout(900)

const url = d.url()

// ---- Mobile --------------------------------------------------------------
const mob = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true })
const m = await page(mob)
await m.goto(BASE, { waitUntil: 'networkidle' })
await m.waitForTimeout(500)
await m.screenshot({ path: `${OUT}/landing-mobile.png` })
await m.goto(url, { waitUntil: 'networkidle' })
await m.waitForSelector('table.grid')
await m.waitForTimeout(800)
await m.screenshot({ path: `${OUT}/mobile.png` })
await m.screenshot({ path: `${OUT}/mobile-full.png`, fullPage: true })

// ---- Rename dialog -------------------------------------------------------
// There is no duplicate-name refusal to shoot any more: names are not unique
// and the form has no way to reject one. This shoots the rename instead.
await d.goto(url, { waitUntil: 'networkidle' })
await d.waitForSelector('table.grid', { timeout: 15000 })
await d.locator('.masthead__line').hover()
await d.locator('.masthead__rename').click()
await d.waitForSelector('.modal__panel', { timeout: 5000 })
await d.waitForTimeout(300)
await d.screenshot({ path: `${OUT}/board-rename.png` })
await d.keyboard.press('Escape')

// ---- 404 -----------------------------------------------------------------
await d.goto(`${BASE}/definitely-not-a-real-calendar-xyz`, { waitUntil: 'networkidle' })
await d.waitForTimeout(700)
await d.screenshot({ path: `${OUT}/landing-missing.png` })

console.log(JSON.stringify({ url, consoleErrors: errors }, null, 2))
await browser.close()
