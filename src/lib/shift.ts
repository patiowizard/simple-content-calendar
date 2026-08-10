import { addDays, fromISODate, toISODate } from './dates'
import type { Post } from '../types'

/**
 * Rescheduling by drag is an *insertion*, not an exchange.
 *
 * Dropping a post on a day that is already taken pushes that day one day later,
 * and its neighbour after that, until the run reaches a day with nothing on it.
 * Nothing ever moves earlier. A swap was the old rule and it was wrong:
 * deciding Tuesday's post now goes out Wednesday shouldn't fling Wednesday's
 * post back to Tuesday, it should slide the rest of the week along.
 *
 * The unit that moves is the *day*, not the post. A day usually holds one post,
 * but it can hold several — see the `+` extra-post control — and those travel
 * together and stay together. It is also the unit that *drags*: a doubled day's
 * handle lives on its first row and hands the planner every id on that day, so
 * `movingIds` is normally one post and sometimes a whole stack.
 *
 * That is what keeps the mover positions honest. The cascade empties the target
 * day completely before the movers land on it, so they can be numbered from 0
 * with nothing to tie against — which is why the planner, not the writer,
 * assigns them: it is the thing that knows the day was cleared.
 *
 * Landing on a day *without* clearing it is a different operation and does not
 * come through here at all. That is the join drop (`joinPosts` in `usePosts`),
 * which appends past the occupants' positions precisely because this guarantee
 * does not hold for it. Don't merge the two paths.
 *
 * The plan is computed twice per drag — once by `CalendarBoard` while the
 * pointer hovers, to light the insertion rule and tint the rows that are about
 * to move, and once by `usePosts.movePost` to write it. Same function both
 * times, so what you were shown is exactly what lands.
 */

export interface ShiftMove {
  id: string
  /** Null when the mover came out of the pocket — it was on no day at all. */
  from: string | null
  to: string
  /**
   * Set on the movers only; undefined means "leave position alone". A pushed
   * day keeps its internal order by not being renumbered at all, and the movers
   * are numbered from 0 because the target day was emptied ahead of them.
   */
  position?: number
}

export interface ShiftPlan {
  /**
   * Bottom-up: the furthest day moves first, so a day is always empty before
   * anything lands on it. Posts that share a day *do* share a date, of course —
   * what this ordering rules out is a post from one day briefly landing on
   * another day's post mid-cascade, which every other viewer would see.
   */
  moves: ShiftMove[]
  /** Every date whose contents change. Feeds the settle flash. */
  dates: string[]
  /** The empty day the cascade terminated on. */
  freeDay: string
}

const EMPTY: ShiftPlan = { moves: [], dates: [], freeDay: '' }

/**
 * The order two posts sharing a day are listed in, top to bottom.
 *
 * Both the render (`postsByDate` in `CalendarBoard`) and the cascade above sort
 * by this, and they have to agree — a day's order is shared state, so it cannot
 * depend on the order rows happened to arrive over the realtime channel. The id
 * tiebreak is what makes it total: two posts can hold the same position after a
 * park and retrieve, and without it the two viewers could disagree.
 */
export function byStackOrder(a: Post, b: Post): number {
  if (a.position !== b.position) return a.position - b.position
  return a.id < b.id ? -1 : a.id > b.id ? 1 : 0
}

/**
 * `movingIds` is one post, or every post on one day when a stack is dragged by
 * its day handle. They must share a day — the caller reads them off a single
 * row's payload, so they always do.
 */
export function planPushDown(
  posts: Post[],
  movingIds: readonly string[],
  targetDate: string
): ShiftPlan {
  const lifted = new Set(movingIds)
  // Sorted so a stack arrives in the order it left in. The movers' new
  // positions are their index here, so this ordering *is* the day's new order.
  const movers = posts.filter((p) => lifted.has(p.id)).sort(byStackOrder)
  if (movers.length === 0 || movers[0].post_date === targetDate) return EMPTY

  // The movers are lifted out before anything is measured. That single step is
  // what makes an upward drag terminate where it should: the day they vacate
  // becomes the gap that absorbs the run, so nothing below the origin moves.
  //
  // Retrieving from the pocket needs no special case for the same reason: an
  // unscheduled post occupies no day, so it is already lifted out.
  const occupants = new Map<string, Post[]>()
  for (const post of posts) {
    if (lifted.has(post.id)) continue
    if (post.post_date === null) continue
    const held = occupants.get(post.post_date)
    if (held) held.push(post)
    else occupants.set(post.post_date, [post])
  }
  for (const stack of occupants.values()) stack.sort(byStackOrder)

  // The day is carried alongside the post rather than read back off it: by
  // construction it is the map key, and that keeps the run free of the null
  // an unscheduled post's date would otherwise introduce.
  //
  // A day contributes everything on it. The whole point of pushing rather than
  // swapping is that a day is a slot in a sequence; emptying only part of one
  // would leave the drop landing on top of what stayed behind.
  const run: { post: Post; day: string }[] = []
  let cursor = targetDate
  while (occupants.has(cursor)) {
    for (const post of occupants.get(cursor)!) run.push({ post, day: cursor })
    cursor = toISODate(addDays(fromISODate(cursor), 1))
  }

  // Walked backwards, so the last day in the run empties first. Within one day
  // the order is free — those posts all land on the same day, and that day was
  // cleared on the previous pass.
  const moves: ShiftMove[] = []
  for (let i = run.length - 1; i >= 0; i--) {
    const { post, day } = run[i]
    moves.push({
      id: post.id,
      from: day,
      to: toISODate(addDays(fromISODate(day), 1)),
    })
  }
  movers.forEach((mover, i) => {
    moves.push({ id: mover.id, from: mover.post_date, to: targetDate, position: i })
  })

  const dates = new Set<string>([targetDate])
  for (const move of moves) {
    if (move.from) dates.add(move.from)
    dates.add(move.to)
  }

  return { moves, dates: [...dates], freeDay: cursor }
}
