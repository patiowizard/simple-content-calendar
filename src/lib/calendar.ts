import type { Board, Post } from '../types.ts'
import { byStackOrder, planPushDown } from './shift.ts'
import type { Change } from '../../server/schema.ts'

export function emptyBoard(title: string): Board {
  return { title, revision: 0, weeks: {}, posts: [] }
}

export class Conflict extends Error {}

export function changeBoard(current: Board, change: Change): Board {
  const board = structuredClone(current)
  const { posts } = board
  switch (change.type) {
    case 'rename':
      board.title = change.title
      break
    case 'week':
      if (change.note) board.weeks[change.date] = change.note
      else delete board.weeks[change.date]
      break
    case 'add': {
      if (posts.some((p) => p.id === change.id)) throw new Conflict('Duplicate post.')
      const day = posts.filter((p) => p.post_date === change.date)
      if (day.length && !change.extra)
        throw new Conflict('That day just filled up. Use + to add another post.')
      posts.push({
        id: change.id,
        post_date: change.date,
        title: change.title,
        position: Math.max(-1, ...day.map((p) => p.position)) + 1,
        person: '',
        script_link: null,
        finish_by: null,
        is_done: false,
      })
      break
    }
    case 'edit': {
      const post = posts.find((p) => p.id === change.id)
      if (!post) throw new Conflict('That post was removed.')
      Object.assign(post, change.patch)
      break
    }
    case 'remove':
      board.posts = posts.filter((p) => p.id !== change.id)
      break
    case 'move': {
      const ids = new Set(change.ids)
      const moving = posts.filter((p) => ids.has(p.id)).sort(byStackOrder)
      if (moving.length !== ids.size || moving.some((p) => p.post_date !== change.from)) {
        throw new Conflict('This post moved or was removed. Check the calendar and try again.')
      }
      if (change.from === change.to) break
      if (change.to === null || change.join) {
        const target = posts.filter((p) => p.post_date === change.to)
        const next = Math.max(-1, ...target.map((p) => p.position)) + 1
        moving.forEach((p, i) => {
          p.post_date = change.to
          p.position = next + i
        })
      } else {
        const plan = planPushDown(posts, change.ids, change.to)
        const byId = new Map<string, Post>(posts.map((p) => [p.id, p]))
        for (const move of plan.moves) {
          const post = byId.get(move.id)!
          post.post_date = move.to
          if (move.position !== undefined) post.position = move.position
        }
      }
      break
    }
  }
  return board
}
