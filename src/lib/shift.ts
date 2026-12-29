import { addDays, fromISODate, toISODate } from './dates.ts'
import type { Post } from '../types.ts'

type ShiftMove = { id: string; from: string | null; to: string; position?: number }

export function byStackOrder(a: Post, b: Post): number {
  if (a.position !== b.position) return a.position - b.position
  return a.id < b.id ? -1 : a.id > b.id ? 1 : 0
}

// Shared by the drag preview, optimistic client and server transaction.
// Lift first so an upward move can stop at the newly vacated day.
export function planPushDown(posts: Post[], movingIds: readonly string[], target: string) {
  const lifted = new Set(movingIds)
  const movers = posts.filter((post) => lifted.has(post.id)).sort(byStackOrder)
  const moves: ShiftMove[] = []
  if (!movers.length || movers[0].post_date === target) return { moves, freeDay: target }

  const occupied = new Map<string, Post[]>()
  for (const post of posts) {
    if (!post.post_date || lifted.has(post.id)) continue
    const day = occupied.get(post.post_date) ?? []
    day.push(post)
    occupied.set(post.post_date, day)
  }

  let cursor = target
  while (occupied.has(cursor)) {
    const next = toISODate(addDays(fromISODate(cursor), 1))
    for (const post of occupied.get(cursor)!) {
      moves.push({ id: post.id, from: cursor, to: next })
    }
    cursor = next
  }
  movers.forEach((post, position) => {
    moves.push({ id: post.id, from: post.post_date, to: target, position })
  })
  return { moves, freeDay: cursor }
}
