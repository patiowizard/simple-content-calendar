import { chromium } from 'playwright'

// Two browsers, one link: does Bob see Alice's edits without reloading?
// Usage: node verify_sync.mjs [baseUrl]

const BASE = process.argv[2] || 'https://when2post.vercel.app'
const NAME = `sync ${Math.random().toString(36).slice(2, 8)}`
// The path is a minted token, not the name — it can only be read back.
const TOKEN = /\/[23456789abcdefghjkmnpqrstvwxyz]{10}$/

const browser = await chromium.launch()
// Two separate contexts = two different "people"
// Tall enough that the rows these steps drag between are all on screen at once.
// dnd-kit auto-scrolls near a viewport edge, and a droppable rectangle measured
// before a scroll is pointing at a different day by the time the cursor arrives.
const viewport = { width: 1440, height: 1100 }
const alice = await (await browser.newContext({ viewport })).newPage()
const bob = await (await browser.newContext({ viewport })).newPage()

// Alice names a calendar
await alice.goto(BASE + '/', { waitUntil: 'networkidle' })
await alice.locator('#calendar-name').fill(NAME)
await alice.locator('button[type=submit]').click()
await alice.waitForURL(TOKEN, { timeout: 15000 })
const boardUrl = alice.url()
console.log('Alice created:', boardUrl)

// Bob opens the SAME link
await bob.goto(boardUrl, { waitUntil: 'networkidle' })
await bob.waitForSelector('table.grid', { timeout: 15000 })
console.log('Bob opened the same link')

const aliceRow = alice.locator('tr.day-row').nth(1)

// 1. Alice types a post title into an empty day.
await aliceRow.locator('.cell-input--post').fill('Alice typed this')
await alice.locator('.masthead__title').click()
console.log('Alice typed a post title')

try {
  await bob.waitForFunction(
    () => document.querySelectorAll('tr.day-row')[1]
      ?.querySelector('.cell-input--post')?.value === 'Alice typed this',
    { timeout: 15000 }
  )
  console.log("✓ Bob sees Alice's title text — text edits sync")
} catch {
  const got = await bob.locator('tr.day-row').nth(1).locator('.cell-input--post').inputValue()
  console.log(`✗ TITLE DID NOT SYNC — Bob still shows "${got}"`)
}

// 2. A pasted script link must reach Bob as buttons, never as a URL.
await aliceRow.hover()
await aliceRow.locator('.link-add').click()
await alice.locator('.cell-input--link').fill('https://example.com/alice-script')
await alice.keyboard.press('Enter')
try {
  await bob.waitForSelector('tr.day-row:nth-child(3) .link-actions', { timeout: 15000 })
  console.log('✓ Bob sees the script link as copy/open/edit buttons')
} catch {
  console.log('✗ SCRIPT LINK DID NOT SYNC to Bob')
}

// 3. A week theme is a shared field too.
await alice.locator('.week-caption').first().hover()
await alice.locator('.week-note').first().click()
await alice.locator('.week-note__input').fill('Teasers, nostalgia bait')
await alice.keyboard.press('Enter')
try {
  await bob.waitForFunction(
    () => document.querySelector('.week-note')?.textContent === 'Teasers, nostalgia bait',
    { timeout: 15000 }
  )
  console.log("✓ Bob sees Alice's week theme")
} catch {
  console.log('✗ WEEK THEME DID NOT SYNC to Bob')
}

// 4. Dragging a row on Alice's screen must move it on Bob's.
await aliceRow.hover()
const hb = await aliceRow.locator('.day-grip').boundingBox()
const tb = await alice.locator('tr.day-row').nth(5).boundingBox()
await alice.mouse.move(hb.x + hb.width / 2, hb.y + hb.height / 2)
await alice.mouse.down()
await alice.mouse.move(hb.x + 40, hb.y + 30, { steps: 6 })
await alice.mouse.move(tb.x + 300, tb.y + tb.height / 2, { steps: 16 })
await alice.mouse.up()
try {
  await bob.waitForFunction(
    () => document.querySelectorAll('tr.day-row')[5]
      ?.querySelector('.cell-input--post')?.value === 'Alice typed this',
    { timeout: 15000 }
  )
  console.log('✓ Bob sees the post move when Alice drags it')
} catch {
  console.log('✗ DRAG DID NOT SYNC to Bob')
}

// 5. Parking a post is a shared move too: it has to leave Bob's day and show up
// on his closed pocket tab, with no reload on his side.
const movedRow = alice.locator('tr.day-row').nth(5)
await movedRow.hover()
const gb = await movedRow.locator('.day-grip').boundingBox()
await alice.mouse.move(gb.x + gb.width / 2, gb.y + gb.height / 2)
await alice.mouse.down()
await alice.mouse.move(gb.x + 60, gb.y + 10, { steps: 6 })
await alice.waitForTimeout(200)
const pocketBox = await alice.locator('.pocket__tab').boundingBox()
await alice.mouse.move(pocketBox.x + pocketBox.width / 2, pocketBox.y + pocketBox.height / 2, { steps: 16 })
await alice.mouse.up()
try {
  await bob.waitForFunction(
    () => document.querySelectorAll('tr.day-row')[5]
      ?.querySelector('.cell-input--post')?.value === '',
    { timeout: 15000 }
  )
  await bob.waitForFunction(
    () => document.querySelector('.pocket__count')?.textContent === '1',
    { timeout: 15000 }
  )
  console.log('✓ Bob sees the post leave its day and land in his pocket')
} catch {
  const day = await bob.locator('tr.day-row').nth(5).locator('.cell-input--post').inputValue()
  const count = await bob.locator('.pocket__count').innerText().catch(() => 'none')
  console.log(`✗ PARKING DID NOT SYNC to Bob — day="${day}", pocket count=${count}`)
}

// 6. A whole day dragged by its day handle has to arrive on Bob's screen whole,
// and in the same order — the posts share a date, so nothing but `position`
// tells them apart, and Bob's rows arrive over the realtime channel in whatever
// order the server sends them.
const layout = (p) =>
  p.locator('tr.day-row').evaluateAll((trs) => {
    let date = ''
    const out = {}
    for (const tr of trs) {
      const slot = tr.querySelector('.day-slot')
      if (slot) date = slot.textContent.trim().replace(/\s+/g, ' ')
      const v = tr.querySelector('.cell-input--post').value
      if (v) (out[date] ??= []).push(v)
    }
    return out
  })
const settle = async () => { await alice.locator('.masthead__title').click(); await alice.waitForTimeout(1100) }
// Scoped to the dates the step touched, not the whole board: an unrelated
// disagreement elsewhere (a failed write earlier in the run) would otherwise
// mask what is being asked here, which is only ever "does Bob's copy of this
// day list the same posts in the same order".
const agree = async (label, dates) => {
  await bob.waitForTimeout(2500)
  const [a, b] = [await layout(alice), await layout(bob)]
  const pick = (m) => Object.fromEntries(dates.map((d) => [d, m[d] ?? []]))
  const same = JSON.stringify(pick(a)) === JSON.stringify(pick(b))
  console.log(`${same ? '✓' : '✗'} ${label}`)
  if (!same) console.log('   Alice:', JSON.stringify(pick(a)), '\n   Bob:  ', JSON.stringify(pick(b)))
}

const stackRow = alice.locator('tr.day-row').nth(9)
await stackRow.locator('.cell-input--post').fill('Stack one')
await settle()
await alice.locator('tr.day-row').nth(12).locator('.cell-input--post').fill('Joiner')
await settle()
await stackRow.hover()
await stackRow.locator('.extra-add').click()
await alice.locator('tr.day-row--draft .cell-input--post').fill('Stack two')
await settle()

await alice.locator('tr.day-row').nth(16).scrollIntoViewIfNeeded()
const stb = await alice.locator('tr.day-row').nth(16).boundingBox()
await alice.locator('tr.day-row').nth(9).hover()
const shb = await alice.locator('tr.day-row').nth(9).locator('.day-grip--stack').boundingBox()
await alice.mouse.move(shb.x + shb.width / 2, shb.y + shb.height / 2)
await alice.mouse.down()
await alice.mouse.move(shb.x + 40, shb.y + 20, { steps: 6 })
await alice.mouse.move(stb.x + 300, stb.y + stb.height / 2, { steps: 16 })
await alice.mouse.up()
await alice.waitForTimeout(2500)

const layoutA = await layout(alice)
const stackDate = Object.keys(layoutA).find((d) => layoutA[d][0] === 'Stack one')
console.log(
  `${JSON.stringify(layoutA[stackDate]) === '["Stack one","Stack two"]' ? '✓' : '✗'} Alice moved the whole day by its handle: ${stackDate} = ${JSON.stringify(layoutA[stackDate])}`
)
await agree("Bob sees the whole day arrive together, in Alice's order", [stackDate])

// 7. And the join drop, which is the one that appends rather than renumbering
// from zero. If it ever wrote position 0 the two posts would tie, and this is
// the check that catches it — Alice's own screen would still look right.
const joinTarget = stackDate
const rows = await alice.locator('tr.day-row').evaluateAll((trs) =>
  trs.map((tr) => tr.querySelector('.cell-input--post').value)
)
const joinerIdx = rows.indexOf('Joiner')
const hostIdx = rows.indexOf('Stack one')
await alice.locator('tr.day-row').nth(joinerIdx).scrollIntoViewIfNeeded()
const jhb = await alice.locator('tr.day-row').nth(joinerIdx).locator('.day-grip').boundingBox()
await alice.mouse.move(jhb.x + jhb.width / 2, jhb.y + jhb.height / 2)
await alice.mouse.down()
await alice.mouse.move(jhb.x + 40, jhb.y + 20, { steps: 6 })
await alice.waitForTimeout(400)
// Measured in two hops. dnd-kit auto-scrolls as the pointer nears a viewport
// edge, so a box read before a long traverse is pointing at a different row by
// the time the cursor gets there; the second reading is taken once the page has
// stopped moving. The pad lives on the day's LAST row, hence hostIdx + 1.
const approach = await alice.locator('tr.day-row').nth(hostIdx + 1).boundingBox()
await alice.mouse.move(approach.x + 200, approach.y + approach.height / 2, { steps: 16 })
await alice.waitForTimeout(500)
const jpb = await alice.locator('tr.day-row').nth(hostIdx + 1).locator('.join-pad').boundingBox()
await alice.mouse.move(jpb.x + jpb.width / 2, jpb.y + jpb.height / 2, { steps: 8 })
await alice.waitForTimeout(300)
await alice.mouse.up()
await alice.waitForTimeout(2500)
const joinedA = (await layout(alice))[joinTarget]
console.log(
  `${JSON.stringify(joinedA) === '["Stack one","Stack two","Joiner"]' ? '✓' : '✗'} Alice's join appended to the end of the day: ${JSON.stringify(joinedA)}`
)
await agree('Bob orders the joined day exactly as Alice does', [joinTarget])

// Alice renames the calendar. The link is a token and does not move, so nothing
// about Bob's URL changes — but his masthead has to follow, which is the only
// reason `boards` is in the realtime publication. If this step fails, check
// that migration ran.
const RENAMED = `${NAME} again`
await alice.locator('.masthead__rename').click()
await alice.waitForSelector('.modal__panel', { timeout: 5000 })
await alice.locator('.modal__panel input').fill(RENAMED)
const bobUrlBefore = bob.url()
await alice.locator('.modal__panel button[type=submit]').click()
await alice.waitForFunction(
  (want) => document.querySelector('.masthead__title')?.textContent === want,
  RENAMED,
  { timeout: 15000 }
)
console.log(`Alice renamed the calendar to "${RENAMED}"`)

try {
  await bob.waitForFunction(
    (want) => document.querySelector('.masthead__title')?.textContent === want,
    RENAMED,
    { timeout: 15000 }
  )
  console.log("✓ Bob's masthead followed the rename")
} catch {
  const got = await bob.locator('.masthead__title').innerText()
  console.log(
    `✗ RENAME DID NOT SYNC — Bob still shows "${got}". Almost always means` +
      ' `alter publication supabase_realtime add table boards;` has not been run on this database.'
  )
}

console.log(`${bob.url() === bobUrlBefore ? '✓' : '✗'} Bob's link did not move: ${bob.url()}`)

await browser.close()
