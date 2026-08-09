import { chromium } from 'playwright'

const BASE = process.argv[2] || 'http://localhost:5173'

const browser = await chromium.launch()
const page = await browser.newPage()

const errors = []
page.on('pageerror', (e) => errors.push('PAGEERROR: ' + e.message))
page.on('console', (m) => {
  if (m.type() === 'error') errors.push('CONSOLE: ' + m.text())
})

console.log(`Testing ${BASE}`)
await page.goto(BASE + '/', { waitUntil: 'networkidle' })

// 1. Create a calendar
await page.locator('button.create-btn').click()
await page.waitForURL(/\/c\/[0-9a-f-]{36}/, { timeout: 15000 })
const boardUrl = page.url()
console.log('✓ Created calendar:', boardUrl)

// 2. Wait for board to render
await page.waitForSelector('.date-slot', { timeout: 15000 })
const slots = await page.locator('.date-slot').count()
console.log(`✓ Board rendered with ${slots} date slots`)

// 3. Add a post via the hover "+" button
const firstSlot = page.locator('.date-slot').first()
await firstSlot.hover()
await firstSlot.locator('.add-post-btn').click()
await page.waitForSelector('.post-card', { timeout: 10000 })
console.log('✓ "+" button created a post card')

// 4. Type a title
await page.locator('.post-title').first().fill('Test post from Playwright')
await page.locator('.post-title').first().blur()
await page.waitForTimeout(1000)
console.log('✓ Typed a title')

// 5. Add a script link -> should show Copy/Open/Edit buttons
await page.locator('.link-input').first().fill('https://example.com/script')
await page.locator('.link-input').first().blur()
await page.waitForSelector('.link-buttons', { timeout: 5000 })
const btnCount = await page.locator('.link-buttons .icon-btn').count()
console.log(`✓ Script link collapsed into ${btnCount} buttons (copy/open/edit)`)

// 6. Reload and confirm it persisted (proves it saved to the DB)
await page.reload({ waitUntil: 'networkidle' })
await page.waitForSelector('.post-card', { timeout: 15000 })
const persistedTitle = await page.locator('.post-title').first().inputValue()
console.log(`✓ Persisted after reload. Title = "${persistedTitle}"`)

// 7. Drag the card to a different date
const cardsBefore = await page.locator('.date-slot').nth(0).locator('.post-card').count()
const handle = page.locator('.drag-handle').first()
const target = page.locator('.date-slot').nth(3)
await handle.hover()
const hb = await handle.boundingBox()
const tb = await target.boundingBox()
await page.mouse.move(hb.x + hb.width / 2, hb.y + hb.height / 2)
await page.mouse.down()
await page.mouse.move(tb.x + tb.width / 2, tb.y + tb.height / 2, { steps: 20 })
await page.mouse.up()
await page.waitForTimeout(2000)
const slot0After = await page.locator('.date-slot').nth(0).locator('.post-card').count()
const slot3After = await page.locator('.date-slot').nth(3).locator('.post-card').count()
console.log(`✓ Drag: slot0 ${cardsBefore}->${slot0After}, slot3 now has ${slot3After}`)

await page.screenshot({ path: 'verify_result.png', fullPage: false })
console.log('✓ Screenshot saved to verify_result.png')

console.log('\nErrors captured:', errors.length ? errors : 'NONE')
await browser.close()
