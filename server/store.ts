import { createHash, randomBytes } from 'node:crypto'
import { DatabaseSync } from 'node:sqlite'
import { changeBoard, Conflict, emptyBoard } from '../src/lib/calendar.ts'
import type { Board } from '../src/types.ts'
import type { Change } from './schema.ts'

export function keyFor(token: string) {
  return createHash('sha256').update(token).digest('hex')
}

// A calendar is the unit of collaboration. Store its bounded snapshot and
// recent request IDs together so retries and multi-day shifts commit atomically.
export function openStore(path: string) {
  const db = new DatabaseSync(path)
  db.exec(`
    PRAGMA journal_mode=WAL;
    PRAGMA synchronous=FULL;
    PRAGMA busy_timeout=3000;
    CREATE TABLE IF NOT EXISTS boards (
      key TEXT PRIMARY KEY, snapshot TEXT NOT NULL, requests TEXT NOT NULL
    ) STRICT;
  `)
  const select = db.prepare('SELECT snapshot, requests FROM boards WHERE key = ?')
  const insert = db.prepare("INSERT INTO boards VALUES (?, ?, '[]')")
  const update = db.prepare('UPDATE boards SET snapshot = ?, requests = ? WHERE key = ?')
  const probe = db.prepare('SELECT 1 FROM boards LIMIT 1')
  function read(key: string) {
    const row = select.get(key)
    if (!row) return
    return {
      board: JSON.parse(String(row.snapshot)) as Board,
      requests: JSON.parse(String(row.requests)) as string[],
    }
  }
  return {
    close: () => db.close(),
    check: () => probe.get(),
    create(title: string) {
      const token = randomBytes(24).toString('base64url')
      insert.run(keyFor(token), JSON.stringify(emptyBoard(title)))
      return token
    },
    get: (key: string) => read(key)?.board,
    write(key: string, requestId: string, change: Change) {
      db.exec('BEGIN IMMEDIATE')
      try {
        const current = read(key)
        if (!current || current.requests.includes(requestId)) {
          db.exec('COMMIT')
          return current?.board
        }
        const board = changeBoard(current.board, change)
        board.revision++
        const snapshot = JSON.stringify(board)
        if (board.posts.length > 2000 || Buffer.byteLength(snapshot) > 1024 * 1024) {
          throw new Conflict('This calendar is full. Remove older posts or start another calendar.')
        }
        if (board.posts.some((p) => p.post_date && p.post_date.length !== 10)) {
          throw new Conflict('That move would exceed the last supported date.')
        }
        update.run(snapshot, JSON.stringify([...current.requests.slice(-63), requestId]), key)
        db.exec('COMMIT')
        return board
      } catch (error) {
        if (db.isTransaction) db.exec('ROLLBACK')
        throw error
      }
    },
  }
}
