import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { buildApp } from '../server/app.ts'

const app = await buildApp(':memory:')
const url = await app.listen({ port: 0, host: '127.0.0.1' })
const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL })
const errors = []
const alice = await browser.newPage({
  viewport: { width: 1320, height: 940 },
  permissions: ['clipboard-read', 'clipboard-write'],
})
const bob = await browser.newPage({
  viewport: { width: 390, height: 844 },
  isMobile: true,
  hasTouch: true,
})
for (const page of [alice, bob]) {
  page.setDefaultTimeout(6000)
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('request', (request) => assert.ok(!request.url().includes('#')))
}
async function edit(field, value) {
  await field.fill(value)
  await field.press('Enter')
}
const row = (page, i) => page.locator('.ledger tbody tr:has(th)').nth(i)
const post = (page, i) => row(page, i).locator('.post input')
async function expectValue(locator, value) {
  const handle = await locator.elementHandle()
  await locator
    .page()
    .waitForFunction(([input, expected]) => input.value === expected, [handle, value], { timeout: 5000 })
}
async function drag(source, destination) {
  const from = await source.boundingBox()
  const to = await destination.boundingBox()
  await alice.mouse.move(from.x + 6, from.y + 10)
  await alice.mouse.down()
  await alice.mouse.move(from.x + 15, from.y + 15)
  await alice.locator('.floating').waitFor()
  await alice.mouse.move(to.x + 20, to.y + 16, { steps: 12 })
  await alice.mouse.up()
}
try {
  await alice.goto(url)
  await alice.getByText('How it works').click()
  await alice.keyboard.press('Escape')
  await alice.getByLabel('Mark Studio tour reel unfinished').click()
  await alice.getByText('Reset example').click()
  await edit(alice.getByLabel('Calendar name'), 'Studio')
  await alice.getByText('Copy link').click()
  const link = await alice.evaluate(() => navigator.clipboard.readText())
  assert.match(link, /#[\w-]{32}$/)
  await bob.goto(link)
  await bob.getByRole('heading', { name: 'Studio', exact: false }).first().waitFor()
  await edit(post(alice, 0), 'Reel')
  await bob.getByLabel('Person for Reel').waitFor()
  await edit(bob.getByLabel('Person for Reel'), 'Sam')
  await expectValue(alice.getByLabel('Person for Reel'), 'Sam')
  await alice.getByLabel('Add script').click()
  await edit(alice.getByLabel('Script link'), 'https://example.com/notes')
  await bob.getByLabel('Open script').waitFor()
  assert.equal(await bob.getByLabel('Open script').getAttribute('href'), 'https://example.com/notes')
  await alice.getByLabel('Due date for Reel').fill('2025-12-31')
  await bob.getByText(/Late/).waitFor()
  await bob.getByLabel('Mark Reel done').click()
  await alice.getByLabel('Mark Reel unfinished').waitFor()
  await edit(alice.getByLabel('Theme for').first(), 'Launch week')
  await expectValue(bob.getByLabel('Theme for').first(), 'Launch week')
  await edit(post(alice, 1), 'Next post')
  await row(alice, 1).getByLabel('Add another').click()
  await edit(alice.getByLabel('Extra post'), 'Extra')
  await bob.getByLabel('Person for Extra').waitFor()
  await drag(alice.getByLabel('Drag Reel'), post(alice, 1))
  await bob.getByLabel('Add post for').first().waitFor()
  await bob.waitForFunction(() => document.querySelectorAll('.post input')[0].value === '')
  assert.deepEqual(
    await bob.locator('.post input').evaluateAll((items) => items.slice(0, 4).map((i) => i.value)),
    ['', 'Reel', 'Next post', 'Extra'],
  )
  await bob.getByLabel('Options for Reel').click()
  await bob.getByText('Unschedule', { exact: true }).click()
  await alice.getByText('Unscheduled', { exact: false }).first().click()
  await alice.locator('.drawer').getByText('Reel').click()
  await alice.getByText('Move post').click()
  await bob.getByLabel('Person for Reel').waitFor()
  await expectValue(bob.getByLabel('Person for Reel'), 'Sam')
  await alice.getByLabel('Rename calendar').click()
  await edit(alice.getByLabel('Calendar name'), 'Renamed')
  await bob.getByText('Renamed').waitFor()
  assert.equal(bob.url(), link)
  await bob.context().setOffline(true)
  await edit(bob.getByLabel('Person for Reel'), 'Avery')
  await bob.getByText('Reconnecting…').waitFor()
  await bob.context().setOffline(false)
  await expectValue(alice.getByLabel('Person for Reel'), 'Avery')
  await alice.reload()
  await expectValue(alice.getByLabel('Person for Reel'), 'Avery')
  await alice.getByLabel('Options for Reel').click()
  await alice.getByText('Delete post').click()
  await alice.getByText('Confirm deletion').click()
  await bob.getByLabel('Person for Reel').waitFor({ state: 'detached' })
  await bob.getByText('Show 4 more weeks').click()
  assert.equal(await bob.locator('.week').count(), 8)
  assert.ok(await bob.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
  await bob.goto(url + '/#invalid')
  await bob.getByText('Calendar not found').waitFor()
  assert.deepEqual(errors, [])
  console.log('Desktop and mobile calendar checks passed')
} finally {
  await browser.close()
  await app.close()
}
