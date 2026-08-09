import { chromium } from 'playwright'

const BASE = process.argv[2] || 'https://simple-content-calendar.vercel.app'

const browser = await chromium.launch()
// Two separate contexts = two different "people"
const alice = await (await browser.newContext()).newPage()
const bob = await (await browser.newContext()).newPage()

// Alice creates a calendar
await alice.goto(BASE + '/', { waitUntil: 'networkidle' })
await alice.locator('button.create-btn').click()
await alice.waitForURL(/\/c\/[0-9a-f-]{36}/, { timeout: 15000 })
const boardUrl = alice.url()
console.log('Alice created:', boardUrl)

// Bob opens the SAME link
await bob.goto(boardUrl, { waitUntil: 'networkidle' })
await bob.waitForSelector('.date-slot', { timeout: 15000 })
console.log('Bob opened the same link')

// Alice adds a post
const slot = alice.locator('.date-slot').first()
await slot.hover()
await slot.locator('.add-post-btn').click()
await alice.waitForSelector('.post-card', { timeout: 10000 })
await alice.locator('.post-title').first().fill('Alice typed this')
await alice.locator('.post-title').first().blur()
console.log('Alice added a post and typed a title')

// 1. Does the card itself appear on Bob's screen without reloading?
await bob.waitForSelector('.post-card', { timeout: 12000 })
console.log('✓ Bob sees the new card appear')

// 2. Does the TITLE TEXT reach Bob? (this is what silently failed before)
try {
  await bob.waitForFunction(
    () => document.querySelector('.post-title')?.value === 'Alice typed this',
    { timeout: 12000 }
  )
  console.log('✓ Bob sees Alice\'s title text — text edits sync')
} catch {
  const got = await bob.locator('.post-title').first().inputValue()
  console.log(`✗ TITLE DID NOT SYNC — Bob still shows "${got}"`)
}

// 3. Does a pasted script link reach Bob as buttons?
await alice.locator('.link-input').first().fill('https://example.com/alice-script')
await alice.locator('.link-input').first().blur()
try {
  await bob.waitForSelector('.link-buttons', { timeout: 12000 })
  console.log('✓ Bob sees the script link as copy/open/edit buttons')
} catch {
  console.log('✗ SCRIPT LINK DID NOT SYNC to Bob')
}

// 4. Does Alice dragging the card move it on Bob's screen?
const aliceHandle = alice.locator('.drag-handle').first()
const aliceTarget = alice.locator('.date-slot').nth(5)
await aliceHandle.hover()
const hb = await aliceHandle.boundingBox()
const tb = await aliceTarget.boundingBox()
await alice.mouse.move(hb.x + hb.width / 2, hb.y + hb.height / 2)
await alice.mouse.down()
await alice.mouse.move(tb.x + tb.width / 2, tb.y + tb.height / 2, { steps: 20 })
await alice.mouse.up()
try {
  await bob.waitForFunction(
    () => document.querySelectorAll('.date-slot')[5]?.querySelector('.post-card') !== null,
    { timeout: 12000 }
  )
  console.log('✓ Bob sees the card move when Alice drags it')
} catch {
  console.log('✗ DRAG DID NOT SYNC to Bob')
}

await browser.close()
