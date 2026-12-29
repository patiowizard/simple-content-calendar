import assert from 'node:assert/strict'
import { test } from 'node:test'
import { mkdtempSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { DatabaseSync, backup } from 'node:sqlite'
import { buildApp } from '../server/app.ts'
import { keyFor, openStore } from '../server/store.ts'
import { Conflict } from '../src/lib/calendar.ts'

const sun = '2027-03-14'
const mon = '2027-03-15'
const tue = '2027-03-16'
const wed = '2027-03-17'
function add(date: string, title: string, extra = false) {
  return { type: 'add', id: crypto.randomUUID(), title, date, extra } as const
}

test('only the matching bearer link grants access, including for edits', async (t) => {
  const app = await buildApp(':memory:', false)
  t.after(() => app.close())
  const create = async (title: string) =>
    app.inject({ method: 'POST', url: '/api/calendars', payload: { title } })
  assert.equal((await create('   ')).statusCode, 400)
  const token = (await create('Studio')).json().token
  const other = (await create('Studio')).json().token
  assert.match(token, /^[\w-]{32}$/)
  assert.notEqual(token, other)
  const get = (key: string) =>
    app.inject({ method: 'GET', url: '/api/board', headers: { authorization: 'Bearer ' + key } })
  const send = (key: string, change: object) =>
    app.inject({
      method: 'PATCH',
      url: '/api/board',
      headers: { authorization: 'Bearer ' + key },
      payload: { change, requestId: crypto.randomUUID() },
    })
  assert.equal((await app.inject('/api/calendars')).statusCode, 404)
  assert.equal((await app.inject('/api/board')).statusCode, 404)
  assert.equal((await get('x'.repeat(32))).statusCode, 404)
  const post = add(sun, 'New post')
  assert.equal((await send(token, post)).statusCode, 200)
  assert.equal((await send(other, { type: 'remove', id: post.id })).statusCode, 200)
  assert.equal((await get(other)).json().posts.length, 0)
  for (const patch of [
    { post_date: mon },
    { script_link: 'javascript:alert(1)' },
    { finish_by: '2026-02-29' },
    { id: post.id },
    { title: 'x'.repeat(241) },
  ]) {
    assert.equal((await send(token, { type: 'edit', id: post.id, patch })).statusCode, 400)
  }
  const result = await get(token)
  assert.equal(result.json().posts.length, 1)
  assert.equal(result.json().revision, 1)
  assert.equal(result.headers['cache-control'], 'no-store')
  assert.equal(result.headers['referrer-policy'], 'no-referrer')
})

test('stack insertion, join, unschedule and retries are atomic across a DST change', (t) => {
  const db = openStore(':memory:')
  t.after(db.close)
  const key = keyFor(db.create('Studio'))
  const write = (change: Parameters<typeof db.write>[2]) => db.write(key, crypto.randomUUID(), change)!
  const a = add(sun, 'A')
  const b = add(mon, 'B')
  const c = add(mon, 'C', true)
  const d = add(tue, 'D')
  for (const post of [a, b, c, d]) write(post)
  assert.throws(() => write(add(sun, 'Collision')), Conflict)
  const shift = { type: 'move', ids: [a.id], from: sun, to: mon, join: false } as const
  const requestId = crypto.randomUUID()
  const first = db.write(key, requestId, { ...shift, ids: [a.id] })!
  assert.equal(first.revision, 5)
  assert.deepEqual(
    first.posts.map((p) => p.post_date),
    [mon, tue, tue, wed],
  )
  assert.deepEqual(db.write(key, requestId, { ...shift, ids: [a.id] }), first)
  assert.throws(() => write({ ...shift, ids: [a.id] }), Conflict)
  assert.deepEqual(db.get(key), first)
  const joined = write({ ...shift, ids: [b.id, c.id], from: tue, join: true })
  assert.deepEqual(
    joined.posts.map((p) => p.position),
    [0, 1, 2, 0],
  )
  write({ type: 'edit', id: a.id, patch: { person: 'Maya', finish_by: tue, is_done: true } })
  write({ ...shift, ids: [a.id], from: mon, to: null })
  const restored = write({ ...shift, ids: [a.id], from: null, to: sun })
  assert.deepEqual(restored.posts[0], {
    ...first.posts[0],
    post_date: sun,
    person: 'Maya',
    finish_by: tue,
    is_done: true,
  })
})

test('restart and online backup preserve data without storing the shared token', async (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'when2post-'))
  t.after(() => rmSync(dir, { recursive: true }))
  const path = join(dir, 'calendar.sqlite')
  const copy = join(dir, 'backup.sqlite')
  const db = openStore(path)
  const token = db.create('Studio')
  const key = keyFor(token)
  const board = db.write(key, crypto.randomUUID(), add(sun, 'Saved'))
  const reader = new DatabaseSync(path, { readOnly: true })
  assert.equal(reader.prepare('SELECT key FROM boards').get()?.key, key)
  await backup(reader, copy)
  reader.close()
  db.close()
  for (const file of [path, copy]) {
    const reopened = openStore(file)
    assert.deepEqual(reopened.get(key), board)
    reopened.close()
  }
})

test('creation has a rate limit', async (t) => {
  const app = await buildApp(':memory:', false)
  t.after(() => app.close())
  for (let i = 0; i <= 30; i++) {
    const response = await app.inject({
      method: 'POST',
      url: '/api/calendars',
      payload: { title: 'Studio' },
    })
    assert.equal(response.statusCode, i < 30 ? 201 : 429)
  }
})
