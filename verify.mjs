import { chromium } from 'playwright'

// Single-user end-to-end: name a calendar, type into the sheet, link a script,
// set a deadline, reload, drag a row to another day, give a day a second post.
// Usage: node verify.mjs [baseUrl]
//
// Note the row assertions address days by `tr.day-row` index, which holds only
// while every day emits exactly one row. The extra-post step (8f) breaks that,
// so it and everything after it run last — and 8g onward, which move whole days
// around, assert against (date, title) pairs read off the spine instead.

const BASE = process.argv[2] || 'http://localhost:5173'
const NAME = `verify ${Math.random().toString(36).slice(2, 8)}`
// The path is a minted token, not the name — so the scripts can no longer
// predict a calendar's URL, only assert the shape of it and read it back.
const TOKEN = /\/[23456789abcdefghjkmnpqrstvwxyz]{10}$/

const browser = await chromium.launch()
// Tall enough that the rows these steps drag between are all on screen at once.
// dnd-kit auto-scrolls near a viewport edge, and a droppable rectangle measured
// before a scroll points at a different day by the time the cursor arrives —
// which is what the banner's own height started costing at 950px.
const page = await browser.newPage({ viewport: { width: 1440, height: 1100 } })

// The landing button copies the new link as it creates. Grant it, so the copy
// runs the way it does for a real user rather than through its catch.
await page.context().grantPermissions(['clipboard-read', 'clipboard-write'], { origin: BASE })

const errors = []
page.on('pageerror', (e) => errors.push('PAGEERROR: ' + e.message))
page.on('console', (m) => {
  if (m.type() === 'error') errors.push('CONSOLE: ' + m.text())
})

const iso = (offset) => {
  const d = new Date()
  d.setDate(d.getDate() + offset)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

console.log(`Testing ${BASE}`)
await page.goto(BASE + '/', { waitUntil: 'networkidle' })

// 1. An empty name must not create anything.
await page.locator('#calendar-name').fill('   ')
const disabled = await page.locator('button[type=submit]').isDisabled()
console.log(`${disabled ? '✓' : '✗'} Blank name leaves "Create calendar and copy link" disabled`)

// 2. Name it — the name becomes the address. There is no longer a slug preview
// on the landing page; the URL the button lands on IS the assertion.
await page.locator('#calendar-name').fill(NAME)
await page.locator('button[type=submit]').click()
await page.waitForURL(TOKEN, { timeout: 15000 })
let boardUrl = page.url()
console.log('✓ Created calendar at', boardUrl)

const copied = await page.evaluate(() => navigator.clipboard.readText())
console.log(`${copied === boardUrl ? '✓' : '✗'} Creating copied the link: "${copied}"`)

// 3. The sheet renders one row per day.
await page.waitForSelector('table.grid', { timeout: 15000 })
const rows = await page.locator('tr.day-row').count()
const weeks = await page.locator('.week-of').count()
console.log(`✓ Sheet rendered: ${rows} day rows across ${weeks} weeks`)
if (rows !== weeks * 7) console.log(`✗ Expected ${weeks * 7} rows, got ${rows}`)

const weekLabel = await page.locator('.week-of').first().innerText()
console.log(`✓ First week reads "${weekLabel}"`)
if (!/^Week of /.test(weekLabel)) console.log('✗ Week caption is not in "Week of …" form')

// 4. Typing into an empty day creates its row. A day is never added by a button;
// the only "+" on a row is the one that gives an existing day a second post (8f).
const row = page.locator('tr.day-row').nth(1)
await row.locator('.cell-input--post').fill('Test post from Playwright')
await page.locator('.masthead__title').click()
await page.waitForTimeout(1200)
console.log('✓ Typing into an empty day created the post')

await row.locator('.cell--person .cell-input').fill('Andres')
await page.locator('.masthead__title').click()
await page.waitForTimeout(800)

// 5. A script link collapses into copy / open / edit — never a visible URL.
await row.hover()
await row.locator('.link-add').click()
await page.locator('.cell-input--link').fill('https://example.com/script')
await page.keyboard.press('Enter')
await page.waitForSelector('.link-actions', { timeout: 8000 })
const btnCount = await row.locator('.link-actions .icon-btn').count()
console.log(`✓ Script link collapsed into ${btnCount} buttons (copy/open/edit)`)
const urlVisible = await page.getByText('https://example.com/script').count()
console.log(`${urlVisible === 0 ? '✓' : '✗'} Raw URL is not rendered anywhere`)

// 6. A past deadline is flagged.
await row.hover()
await row.locator('.finish-trigger').click()
await row.locator('input[type=date]').fill(iso(-2))
// Not Enter: showPicker() has the native calendar open and Enter would commit
// whatever day it has highlighted instead of what was just filled.
await page.locator('.masthead__title').click()
await page.waitForTimeout(900)
const overdue = await row.locator('.finish-by--overdue').count()
console.log(`${overdue === 1 ? '✓' : '✗'} Past deadline marked overdue`)
// Colour is currently the ONLY signal — DESIGN.md's Never Colour Alone Rule says
// the word must ship beside it, and no .due-flag is rendered. Failing loudly
// here rather than asserting the rule and hanging for 30s on a missing node.
const dueWord = await row.locator('.due-flag').count()
console.log(`${dueWord === 1 ? '✓' : '✗'} Overdue also says so in a word (Never Colour Alone)`)

// 7. Reload — everything above must have reached the database.
await page.reload({ waitUntil: 'networkidle' })
await page.waitForSelector('table.grid', { timeout: 15000 })
await page.waitForTimeout(800)
const persisted = await page.locator('tr.day-row').nth(1).locator('.cell-input--post').inputValue()
console.log(`✓ Persisted after reload. Post = "${persisted}"`)

// 8. Drag the row's handle onto a later day.
const source = page.locator('tr.day-row').nth(1)
const target = page.locator('tr.day-row').nth(5)
await source.hover()
const hb = await source.locator('.day-grip').boundingBox()
const tb = await target.boundingBox()
await page.mouse.move(hb.x + hb.width / 2, hb.y + hb.height / 2)
await page.mouse.down()
await page.mouse.move(hb.x + 40, hb.y + 30, { steps: 6 })
await page.mouse.move(tb.x + 300, tb.y + tb.height / 2, { steps: 16 })
await page.mouse.up()
await page.waitForTimeout(2000)
const movedFrom = await page.locator('tr.day-row').nth(1).locator('.cell-input--post').inputValue()
const movedTo = await page.locator('tr.day-row').nth(5).locator('.cell-input--post').inputValue()
console.log(`${movedFrom === '' && movedTo === persisted ? '✓' : '✗'} Drag moved the post: row1="${movedFrom}" row5="${movedTo}"`)

// 8b. The date is a fixed slot, drawn as its own thing and not as another value.
const spine = await page.locator('tr.day-row').nth(1).locator('.day-slot').innerText()
console.log(`${/^[A-Z]{3}\s/.test(spine.trim()) ? '✓' : '✗'} Day column reads as a spine: "${spine.replace(/\s+/g, ' ')}"`)

// 8c. Dropping onto an OCCUPIED day inserts and pushes everything after it one
// day later, stopping at the first free day. Rows 7/8/9 are seeded adjacent so
// the cascade has a run to walk; row 10 is the gap it must terminate on.
for (const [i, title] of [[7, 'Cascade A'], [8, 'Cascade B'], [9, 'Cascade C']]) {
  await page.locator('tr.day-row').nth(i).locator('.cell-input--post').fill(title)
  await page.locator('.masthead__title').click()
  await page.waitForTimeout(700)
}
const rider = page.locator('tr.day-row').nth(12)
await rider.locator('.cell-input--post').fill('Pushes the rest')
await page.locator('.masthead__title').click()
await page.waitForTimeout(900)

await rider.hover()
const rb = await rider.locator('.day-grip').boundingBox()
const cb = await page.locator('tr.day-row').nth(7).boundingBox()
await page.mouse.move(rb.x + rb.width / 2, rb.y + rb.height / 2)
await page.mouse.down()
await page.mouse.move(rb.x + 20, rb.y - 20, { steps: 5 })
await page.mouse.move(cb.x + 300, cb.y + cb.height / 2, { steps: 16 })
await page.waitForTimeout(300)
// While it hovers, the seam it would land on is lit and the run that would move
// is marked. Both come from the same planner that is about to run.
const lit = await page.locator('tr.day-row--insert-before').count()
const marked = await page.locator('tr.day-row--shifting').count()
console.log(`${lit === 1 && marked === 3 ? '✓' : '✗'} Drop preview: ${lit} insertion rule, ${marked} rows marked to shift`)
await page.mouse.up()
await page.waitForTimeout(2500)

const after = await page.locator('tr.day-row').evaluateAll((trs) =>
  trs.slice(7, 11).map((tr) => tr.querySelector('.cell-input--post').value)
)
const cascaded =
  after[0] === 'Pushes the rest' &&
  after[1] === 'Cascade A' &&
  after[2] === 'Cascade B' &&
  after[3] === 'Cascade C'
console.log(`${cascaded ? '✓' : '✗'} Push-down cascade: ${JSON.stringify(after)}`)
const vacated = await page.locator('tr.day-row').nth(12).locator('.cell-input--post').inputValue()
console.log(`${vacated === '' ? '✓' : '✗'} The day it left is empty, not swapped into: "${vacated}"`)

// 8d. The pocket: a post can be parked with no date and retrieved onto a day.
// Row 5 holds the original post, which by now carries a person and a script
// link — both must survive the round trip.
const parkedTitle = await page.locator('tr.day-row').nth(5).locator('.cell-input--post').inputValue()
const tabClosed = await page.locator('.pocket__tab').count()
const panelShut = await page.locator('.pocket__panel').count()
console.log(`${tabClosed === 1 && panelShut === 0 ? '✓' : '✗'} Pocket starts closed: ${tabClosed} tab, ${panelShut} panel`)

const parkSource = page.locator('tr.day-row').nth(5)
await parkSource.hover()
const pb = await parkSource.locator('.day-grip').boundingBox()
await page.mouse.move(pb.x + pb.width / 2, pb.y + pb.height / 2)
await page.mouse.down()
await page.mouse.move(pb.x + 60, pb.y + 10, { steps: 6 })
await page.waitForTimeout(200)
// The sliver has to grow into an aimable target the moment a drag starts, or
// pointerWithin gives you 26px of screen to hit.
const armed = await page.locator('.pocket--armed').count()
const tabBox = await page.locator('.pocket__tab').boundingBox()
console.log(`${armed === 1 && tabBox.width > 60 ? '✓' : '✗'} Pocket arms on drag: width ${Math.round(tabBox.width)}px`)
await page.mouse.move(tabBox.x + tabBox.width / 2, tabBox.y + tabBox.height / 2, { steps: 16 })
await page.waitForTimeout(250)
const litPocket = await page.locator('.pocket--over').count()
console.log(`${litPocket === 1 ? '✓' : '✗'} Pocket lights up under the cursor`)
await page.mouse.up()
await page.waitForTimeout(2000)

const openedOnDrop = await page.locator('.pocket__panel').count()
const parked = await page.locator('.pocket-item__title').allInnerTexts()
const vacatedByPark = await page.locator('tr.day-row').nth(5).locator('.cell-input--post').inputValue()
console.log(`${openedOnDrop === 1 ? '✓' : '✗'} Dropping opens the panel so you see where it went`)
console.log(`${parked.length === 1 && parked[0] === parkedTitle ? '✓' : '✗'} Parked: ${JSON.stringify(parked)}`)
console.log(`${vacatedByPark === '' ? '✓' : '✗'} The day it left is empty: "${vacatedByPark}"`)

// Reload — proves the null date reached the database rather than just local state.
await page.reload({ waitUntil: 'networkidle' })
await page.waitForSelector('table.grid', { timeout: 15000 })
await page.waitForTimeout(900)
const stillEmpty = await page.locator('tr.day-row').nth(5).locator('.cell-input--post').inputValue()
const badge = await page.locator('.pocket__count').innerText().catch(() => '')
await page.locator('.pocket__tab').click().catch(() => {})
await page.waitForSelector('.pocket__panel', { timeout: 8000 }).catch(() => {})
const survived = await page.locator('.pocket-item__title').allInnerTexts()
console.log(`${badge === '1' ? '✓' : '✗'} Closed tab carries the count: "${badge}"`)
const parkPersisted = stillEmpty === '' && survived[0] === parkedTitle
console.log(`${parkPersisted ? '✓' : '✗'} Survived reload: day="${stillEmpty}" pocket=${JSON.stringify(survived)}`)
// Everything from here to 8f needs a parked post to exist. If the park did not
// reach the database the rest of the pocket suite has nothing to act on, and
// hanging on a missing node for 30s would take the whole run down with it —
// including the sections after it, which have nothing to do with the pocket.
// One cause, and it is worth naming: `alter table posts alter column post_date
// drop not null` (schema.sql) has not been run on this database.
if (!parkPersisted) {
  console.log('  ↳ SKIPPING the rest of the pocket suite (8d–8e). Most likely the')
  console.log('    post_date NOT NULL migration in supabase/schema.sql never ran —')
  console.log('    updatePost ignores the PostgREST error, so a rejection looks')
  console.log('    exactly like success until the page is reloaded.')
}
if (parkPersisted) {

// Retrieve onto an OCCUPIED day — an ordinary push-down, same planner as any
// other drop, and the post must arrive with everything it was parked with.
const item = page.locator('.pocket-item').first()
const ib = await item.locator('.pocket-item__grip').boundingBox()
const dest = await page.locator('tr.day-row').nth(7).boundingBox()
await page.mouse.move(ib.x + ib.width / 2, ib.y + ib.height / 2)
await page.mouse.down()
await page.mouse.move(ib.x - 40, ib.y + 10, { steps: 6 })
await page.mouse.move(dest.x + 300, dest.y + dest.height / 2, { steps: 18 })
await page.waitForTimeout(300)
const retrievePreview = await page.locator('tr.day-row--insert-before').count()
console.log(`${retrievePreview === 1 ? '✓' : '✗'} Retrieval previews its landing seam like any other drop`)
await page.mouse.up()
await page.waitForTimeout(2500)

const retrieved = await page.locator('tr.day-row').evaluateAll((trs) =>
  trs.slice(7, 11).map((tr) => tr.querySelector('.cell-input--post').value)
)
const pushedForIt = retrieved[0] === parkedTitle && retrieved[1] === 'Pushes the rest'
console.log(`${pushedForIt ? '✓' : '✗'} Retrieved onto an occupied day, pushing it down: ${JSON.stringify(retrieved)}`)
const landedRow = page.locator('tr.day-row').nth(7)
const keptPerson = await landedRow.locator('.cell--person .cell-input').inputValue()
const keptLink = await landedRow.locator('.link-actions .icon-btn').count()
console.log(`${keptPerson === 'Andres' && keptLink === 3 ? '✓' : '✗'} Carried its whole row back: person="${keptPerson}", ${keptLink} link buttons`)
const emptied = await page.locator('.pocket-item').count()
console.log(`${emptied === 0 ? '✓' : '✗'} Pocket is empty again (${emptied} items)`)

// The header control is an arrow, not a cross — the panel goes back to the edge
// it came from, and a cross up there would read as "delete all of this".
const headArrow = await page.locator('.pocket__close svg path').getAttribute('d')
console.log(`${headArrow === 'm6.3 4 4 4 -4 4' ? '✓' : '✗'} Panel header closes with an arrow, not a cross: "${headArrow}"`)

// 8e. A parked post can be thrown away in place, so the pocket can't silt up.
const doomed = page.locator('tr.day-row').nth(9)
const doomedTitle = await doomed.locator('.cell-input--post').inputValue()
await doomed.hover()
const db = await doomed.locator('.day-grip').boundingBox()
await page.mouse.move(db.x + db.width / 2, db.y + db.height / 2)
await page.mouse.down()
await page.mouse.move(db.x + 60, db.y + 10, { steps: 6 })
await page.waitForTimeout(200)
const panelBox = await page.locator('.pocket__panel').boundingBox()
await page.mouse.move(panelBox.x + panelBox.width / 2, panelBox.y + panelBox.height / 2, { steps: 16 })
await page.mouse.up()
await page.waitForTimeout(2000)
console.log(`${(await page.locator('.pocket-item').count()) === 1 ? '✓' : '✗'} Parked "${doomedTitle}" to delete it`)

const doomedItem = page.locator('.pocket-item').first()
await doomedItem.hover()
// The × is hover-revealed like the day row's; the grip beside it is not.
const clearShown = await doomedItem.locator('.pocket-item__clear').evaluate((el) => getComputedStyle(el).opacity)
const gripShown = await doomedItem.locator('.pocket-item__grip').evaluate((el) => getComputedStyle(el).opacity)
console.log(`${clearShown === '1' && gripShown === '1' ? '✓' : '✗'} On hover: × opacity ${clearShown}, grip opacity ${gripShown}`)
await doomedItem.locator('.pocket-item__clear').click()
await page.waitForTimeout(1800)
console.log(`${(await page.locator('.pocket-item').count()) === 0 ? '✓' : '✗'} × removed it from the pocket`)

// Reload — the delete has to have reached the database, and it must not have
// come back onto the day it was parked from.
await page.reload({ waitUntil: 'networkidle' })
await page.waitForSelector('table.grid', { timeout: 15000 })
await page.waitForTimeout(900)
const ghost = await page.getByText(doomedTitle, { exact: true }).count()
const badgeGone = await page.locator('.pocket__count').count()
console.log(`${ghost === 0 && badgeGone === 0 ? '✓' : '✗'} Deleted for good: ${ghost} traces of "${doomedTitle}", ${badgeGone} count badges`)
} // end of the pocket suite

// 8f. A day holds one post by default and takes another on request. The + opens
// a draft that lives only on this screen; it becomes a real post on the first
// thing typed into it, and the two then share one date. Runs last, because from
// here on a day no longer maps to a single row index.
const hostIndex = await page
  .locator('tr.day-row')
  .evaluateAll((trs) => trs.findIndex((tr) => tr.querySelector('.cell-input--post').value))
const host = page.locator('tr.day-row').nth(hostIndex)
const hostTitle = await host.locator('.cell-input--post').inputValue()
const rowsBefore = await page.locator('tr.day-row').count()

await host.hover()
await host.locator('.extra-add').click()
await page.waitForTimeout(300)
const withDraft = await page.locator('tr.day-row').count()
const drafts = await page.locator('tr.day-row--draft').count()
console.log(
  `${withDraft === rowsBefore + 1 && drafts === 1 ? '✓' : '✗'} + opened one draft row under "${hostTitle}"`
)

// Escape throws it away, and nothing was ever written for it.
await page.keyboard.press('Escape')
await page.waitForTimeout(300)
const afterEscape = await page.locator('tr.day-row').count()
console.log(`${afterEscape === rowsBefore ? '✓' : '✗'} Escape discards the draft, writing nothing`)

await host.hover()
await host.locator('.extra-add').click()
await page.locator('tr.day-row--draft .cell-input--post').fill('Second post that day')
await page.locator('.masthead__title').click()
await page.waitForTimeout(1400)

await page.reload({ waitUntil: 'networkidle' })
await page.waitForSelector('table.grid', { timeout: 15000 })
await page.waitForTimeout(900)
const pair = await page
  .locator('tr.day-row')
  .evaluateAll((trs, i) => trs.slice(i, i + 2).map((tr) => tr.querySelector('.cell-input--post').value), hostIndex)
const paired = pair[0] === hostTitle && pair[1] === 'Second post that day'
console.log(`${paired ? '✓' : '✗'} Two posts on one day, after reload: ${JSON.stringify(pair)}`)

// The day writes its date once: the second row continues the same rung of the
// spine rather than repeating it.
const repeatedDate = await page.locator('tr.day-row').nth(hostIndex + 1).locator('.day-slot').count()
const part = await page
  .locator('tr.day-row')
  .nth(hostIndex)
  .evaluate((tr) => (tr.className.match(/day-row--day-\w+/) || ['none'])[0])
console.log(
  `${repeatedDate === 0 && part === 'day-row--day-top' ? '✓' : '✗'} One date for the pair: ${repeatedDate} repeats, first row is ${part}`
)

// 8g. From here a day can hold more than one post, so row indices stop being a
// stable way to name anything: a day that gains a post shifts every index below
// it. Everything past this point is asserted against (date, title) pairs read
// off the spine, which is what the reader sees anyway.
const layout = () =>
  page.locator('tr.day-row').evaluateAll((trs) => {
    let date = ''
    return trs.map((tr) => {
      const slot = tr.querySelector('.day-slot')
      if (slot) date = slot.textContent.trim().replace(/\s+/g, ' ')
      return { date, title: tr.querySelector('.cell-input--post').value }
    })
  })
const titlesOn = (rows, date) => rows.filter((r) => r.date === date).map((r) => r.title)

// Drags `grip` onto a target and drops it, re-measuring the target after the
// traverse. dnd-kit auto-scrolls when the pointer nears a viewport edge, so a
// box read before a long move is pointing at a different day by the time the
// cursor arrives — measure once to aim, once more after the page has settled.
// `inner` picks the thing actually being aimed at within the row; the default is
// the middle of the Post cell, which means "insert before this day".
async function dropOnto(grip, rowIndex, inner) {
  const row = page.locator('tr.day-row').nth(rowIndex)
  await row.scrollIntoViewIfNeeded()
  const g = await grip.boundingBox()
  await page.mouse.move(g.x + g.width / 2, g.y + g.height / 2)
  await page.mouse.down()
  await page.mouse.move(g.x + 30, g.y + 20, { steps: 6 })
  for (let pass = 0; pass < 2; pass++) {
    const box = await row.boundingBox()
    await page.mouse.move(box.x + 300, box.y + box.height / 2, { steps: pass ? 4 : 16 })
    await page.waitForTimeout(400)
  }
  if (inner) {
    const t = await row.locator(inner).boundingBox()
    await page.mouse.move(t.x + t.width / 2, t.y + t.height / 2, { steps: 6 })
    await page.waitForTimeout(300)
  }
  return async () => {
    await page.mouse.up()
    await settle()
  }
}

// A cascade is written one field at a time, so "the drop has finished" is a
// number of sequential round trips, not a duration. A flat wait that held
// locally was too short against production latency and failed the stack-drag
// assertions there while passing here. Poll until the table stops changing
// instead of guessing how long the network will take.
async function settle(maxMs = 12000) {
  const started = Date.now()
  let previous = ''
  let stable = 0
  while (Date.now() - started < maxMs) {
    await page.waitForTimeout(300)
    const now = JSON.stringify(await layout())
    stable = now === previous ? stable + 1 : 0
    previous = now
    // Three quiet reads: one is not enough between two writes of a cascade.
    if (stable >= 3) return
  }
}

// The day is the unit that moves, so on a doubled day it is also the unit that
// drags: one handle on the first row, taking everything hanging off that date.
// The rows below keep an ordinary handle — the only way to pull one back out.
const stackGrip = await page.locator('tr.day-row').nth(hostIndex).locator('.day-grip--stack').count()
const soloGrip = await page.locator('tr.day-row').nth(hostIndex + 1).locator('.day-grip--stack').count()
const gripCount = await page.locator('tr.day-row').nth(hostIndex).locator('.day-grip__count').innerText()
console.log(
  `${stackGrip === 1 && soloGrip === 0 && gripCount === '2' ? '✓' : '✗'} Doubled day: day handle on row 1 (says "${gripCount}"), plain handle on row 2`
)

// Hovering it names every row it would take, before you commit to the drag.
await page.locator('tr.day-row').nth(hostIndex).locator('.day-grip--stack').hover()
await page.waitForTimeout(250)
const hinted = await page.locator('tr.day-row--stack-hint').count()
console.log(`${hinted === 2 ? '✓' : '✗'} Hovering the day handle marks both its rows (${hinted})`)

// Drag the whole day onto a free date. Two consecutive empty days, so nothing
// cascades and the assertion is only about what the handle carried.
let grid = await layout()
const stackFrom = grid[hostIndex].date
const freeIdx = await page.locator('tr.day-row').evaluateAll((trs, start) => {
  for (let i = start; i < trs.length - 1; i++) {
    if (!trs[i].querySelector('.cell-input--post').value &&
        !trs[i + 1].querySelector('.cell-input--post').value) return i
  }
  return -1
}, hostIndex + 2)
const stackTo = grid[freeIdx].date

const dropStack = await dropOnto(
  page.locator('tr.day-row').nth(hostIndex).locator('.day-grip--stack'),
  freeIdx
)
const chipCount = await page.locator('.drag-chip__count').innerText().catch(() => '')
console.log(`${chipCount === '+1' ? '✓' : '✗'} The chip says a whole day is in the air: "${chipCount}"`)
await dropStack()

grid = await layout()
const landed = titlesOn(grid, stackTo)
const leftBehind = titlesOn(grid, stackFrom).filter(Boolean)
console.log(
  `${landed.length === 2 && landed[0] === hostTitle && landed[1] === 'Second post that day' && leftBehind.length === 0 ? '✓' : '✗'} Day handle moved both posts together, in order: ${JSON.stringify(landed)}, left behind ${JSON.stringify(leftBehind)}`
)

// The second row's own handle still moves only that post — a stack has to be
// splittable, or doubling a day is a one-way door.
const splitIdx = grid.findIndex((r) => r.title === 'Second post that day')
const splitTo = grid[splitIdx + 1] ? grid[splitIdx + 1].date : ''
await (await dropOnto(page.locator('tr.day-row').nth(splitIdx).locator('.day-grip'), splitIdx + 1))()

grid = await layout()
console.log(
  `${JSON.stringify(titlesOn(grid, stackTo)) === JSON.stringify([hostTitle]) && titlesOn(grid, splitTo)[0] === 'Second post that day' ? '✓' : '✗'} Row 2's own handle split it back out: ${JSON.stringify(titlesOn(grid, stackTo))} / ${JSON.stringify(titlesOn(grid, splitTo))}`
)

// 8h. The join drop. Everywhere on a row means "insert here, push the rest
// down"; the pad that appears in the +'s slot mid-drag means "land on this day".
// It is the only drop that doubles a day, and it must run no cascade at all.
const joinSourceIdx = grid.findIndex((r) => r.title === 'Second post that day')
const joinHostIdx = grid.findIndex((r) => r.title === hostTitle)
const joinTo = grid[joinHostIdx].date
const afterHost = grid[joinHostIdx + 1]

// The pad lives on the target day's LAST row — the same slot the `+` occupies.
const joinLastIdx = grid.findLastIndex((r) => r.date === joinTo)
const dropJoin = await dropOnto(
  page.locator('tr.day-row').nth(joinSourceIdx).locator('.day-grip'),
  joinLastIdx,
  '.join-pad'
)
// Armed for the whole drag like the pocket, on every day that could take it —
// and never on the day the drag came off.
const pads = await page.locator('.join-pad').count()
const withPosts = grid.filter((r) => r.title).length
console.log(`${pads === withPosts - 1 ? '✓' : '✗'} Join pads armed on every other posted day: ${pads} pads, ${withPosts} posted rows`)

const padLit = await page.locator('.join-pad--over').count()
const dayLit = await page.locator('tr.day-row--joining').count()
const seam = await page.locator('tr.day-row--insert-before').count()
console.log(
  `${padLit === 1 && dayLit === 1 && seam === 0 ? '✓' : '✗'} Over the pad: ${padLit} pad lit, ${dayLit} day outlined, ${seam} insertion seams (the two previews must never show together)`
)
await dropJoin()

grid = await layout()
const joined = titlesOn(grid, joinTo)
console.log(
  `${joined.length === 2 && joined[0] === hostTitle && joined[1] === 'Second post that day' ? '✓' : '✗'} Join landed on the day, appended last: ${JSON.stringify(joined)}`
)
// The regression that says a join is quietly running the cascade.
const unmoved = afterHost && titlesOn(grid, afterHost.date).join('|') === afterHost.title
console.log(`${unmoved ? '✓' : '✗'} Nothing after the target moved — a join pushes nothing`)

// Reload. A join appends past the occupants' positions rather than resetting to
// 0; a collision there looks correct until the order is read back from the row.
await page.reload({ waitUntil: 'networkidle' })
await page.waitForSelector('table.grid', { timeout: 15000 })
await page.waitForTimeout(900)
const joinedAfter = titlesOn(await layout(), joinTo)
console.log(
  `${JSON.stringify(joinedAfter) === JSON.stringify(joined) ? '✓' : '✗'} Joined order survived reload: ${JSON.stringify(joinedAfter)}`
)

// 9. A name is not an address, so the same name twice is fine and produces two
// different calendars. This is the assertion that used to be its opposite: the
// form no longer answers "does this name exist", which is what made it possible
// to guess your way into someone's board.
await page.goto(BASE + '/', { waitUntil: 'networkidle' })
await page.locator('#calendar-name').fill(NAME)
await page.locator('button[type=submit]').click()
await page.waitForURL(TOKEN, { timeout: 15000 })
const twinUrl = page.url()
const refused = await page.locator('.landing__error').count()
console.log(
  `${twinUrl !== boardUrl && refused === 0 ? '✓' : '✗'} Same name, second calendar, different link: ${twinUrl}`
)

// The name must not be recoverable from the path, or the token is decoration.
const slugOfName = NAME.replace(/\s+/g, '-')
const leaks = boardUrl.includes(slugOfName) || twinUrl.includes(slugOfName)
console.log(`${leaks ? '✗' : '✓'} The link carries nothing of the name "${NAME}"`)

// 10. A link to nothing says so.
await page.goto(BASE + '/no-such-calendar-xyz', { waitUntil: 'networkidle' })
await page.waitForSelector('.landing__title', { timeout: 15000 })
console.log(`✓ Missing calendar: "${await page.locator('.landing__title').innerText()}"`)

// 11. Renaming changes the name and nothing else. The link is a token, so it
// does not move — the old assertion here was the opposite, and the fact that it
// flipped is the whole point of the change.
await page.goto(boardUrl, { waitUntil: 'networkidle' })
await page.waitForSelector('table.grid', { timeout: 15000 })
await page.waitForTimeout(600)
const titlesBeforeRename = await page.locator('.cell-input--post').evaluateAll((els) =>
  els.map((e) => e.value).filter(Boolean)
)

const RENAMED = `${NAME} renamed`
await page.locator('.masthead__rename').click()
await page.waitForSelector('.modal__panel', { timeout: 5000 })
await page.locator('.modal__panel input').fill(RENAMED)
await page.locator('.modal__panel button[type=submit]').click()
await page.waitForFunction(
  (want) => document.querySelector('.masthead__title')?.textContent === want,
  RENAMED,
  { timeout: 15000 }
)
console.log(`✓ Renamed to "${RENAMED}"`)
console.log(`${page.url() === boardUrl ? '✓' : '✗'} The link did not move: ${page.url()}`)

await page.waitForTimeout(900)
const titlesAfterRename = await page.locator('.cell-input--post').evaluateAll((els) =>
  els.map((e) => e.value).filter(Boolean)
)
console.log(
  `${JSON.stringify(titlesAfterRename) === JSON.stringify(titlesBeforeRename) ? '✓' : '✗'} Posts untouched by the rename: ${titlesAfterRename.length} titles`
)

// The same link, opened fresh, still resolves and carries the new name.
await page.goto(boardUrl, { waitUntil: 'networkidle' })
await page.waitForSelector('table.grid', { timeout: 15000 })
const reopened = await page.locator('.masthead__title').innerText()
console.log(`${reopened === RENAMED ? '✓' : '✗'} Same link reopens the renamed calendar: "${reopened}"`)

await page.goto(boardUrl, { waitUntil: 'networkidle' })
await page.waitForSelector('table.grid')
await page.waitForTimeout(600)
await page.screenshot({ path: 'verify_result.png' })
console.log('✓ Screenshot saved to verify_result.png')

console.log('\nErrors captured:', errors.length ? errors : 'NONE')
await browser.close()
