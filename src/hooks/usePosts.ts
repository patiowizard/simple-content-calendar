import { useCallback, useEffect, useRef, useState } from 'react'
import { supabase } from '../lib/supabase'
import { byStackOrder, planPushDown, type ShiftPlan } from '../lib/shift'
import type { Post } from '../types'

/**
 * One board's posts, kept live.
 *
 * A calendar day holds one post by default and can hold more, added one at a
 * time through the row's `+` — so a date narrows things down but is not a key.
 * Anything editing an existing post goes through `updatePost` with its id.
 * `setField` exists only for the day that has no post yet, where there is no id
 * to name.
 *
 * Rows are created lazily: an empty day has no row at all until someone types
 * into it, which is what keeps a calendar that runs forever from needing a row
 * per day.
 *
 * A post with no date is a parked one — `post_date === null` means unscheduled,
 * sitting in the pocket. It is still a normal row on this board and still
 * arrives on the same realtime channel; it simply isn't on a day.
 */
export function usePosts(boardId: string) {
  const [posts, setPosts] = useState<Post[]>([])
  const [loading, setLoading] = useState(true)
  const postsRef = useRef<Post[]>([])
  postsRef.current = posts

  // Two fields on the same empty day can be committed a few milliseconds apart.
  // Without this, each one inserts its own row and the day ends up doubled.
  const creating = useRef(new Map<string, Promise<Post | null>>())

  useEffect(() => {
    let cancelled = false

    async function load() {
      setLoading(true)
      const { data, error } = await supabase
        .from('posts')
        .select('*')
        .eq('board_id', boardId)
        // Explicit about nulls so parked posts sort to the end rather than
        // depending on the server's default for an ascending order.
        .order('post_date', { ascending: true, nullsFirst: false })
        .order('position', { ascending: true })
      if (!cancelled) {
        if (!error && data) setPosts(data as Post[])
        setLoading(false)
      }
    }
    load()

    const channel = supabase
      .channel(`posts-${boardId}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'posts', filter: `board_id=eq.${boardId}` },
        (payload) => {
          if (payload.eventType === 'INSERT') {
            const row = payload.new as Post
            setPosts((prev) => (prev.some((p) => p.id === row.id) ? prev : [...prev, row]))
          } else if (payload.eventType === 'UPDATE') {
            const row = payload.new as Post
            setPosts((prev) => prev.map((p) => (p.id === row.id ? row : p)))
          } else if (payload.eventType === 'DELETE') {
            const row = payload.old as Post
            setPosts((prev) => prev.filter((p) => p.id !== row.id))
          }
        }
      )
      .subscribe()

    return () => {
      cancelled = true
      supabase.removeChannel(channel)
    }
  }, [boardId])

  const updatePost = useCallback(async (id: string, patch: Partial<Post>) => {
    setPosts((prev) => prev.map((p) => (p.id === id ? { ...p, ...patch } : p)))
    await supabase.from('posts').update(patch).eq('id', id)
  }, [])

  /**
   * Write a field on a day that has no post yet, creating it.
   *
   * This is the one path where a post is identified by its day rather than its
   * id, because it has no id yet. Everything else — including a day's second
   * post — goes through `updatePost`.
   *
   * `postDate` always comes from a rendered day and is never null, so a parked
   * post can neither be found by the lookup below nor collide with the
   * date-keyed in-flight map. Parked posts are edited through `updatePost`.
   */
  const setField = useCallback(
    async (postDate: string, patch: Partial<Post>) => {
      // Callers only reach here for an empty day, so this normally finds
      // nothing. When it does find something, it has to resolve the day the
      // same way the table does, or "the day's post" would mean one thing on
      // screen and another here.
      const existing = postsRef.current
        .filter((p) => p.post_date === postDate)
        .sort(byStackOrder)[0]
      if (existing) {
        await updatePost(existing.id, patch)
        return
      }

      const inFlight = creating.current.get(postDate)
      if (inFlight) {
        const row = await inFlight
        if (row) await updatePost(row.id, patch)
        return
      }

      const insert = Promise.resolve(
        supabase
          .from('posts')
          .insert({ board_id: boardId, post_date: postDate, position: 0, ...patch })
          .select()
          .single()
      ).then(({ data, error }) => (!error && data ? (data as Post) : null))

      creating.current.set(postDate, insert)
      const row = await insert
      creating.current.delete(postDate)
      if (row) setPosts((prev) => (prev.some((p) => p.id === row.id) ? prev : [...prev, row]))
    },
    [boardId, updatePost]
  )

  /**
   * Add another post to a day that already has one — what the row's `+` commits
   * to once something has been typed into its draft.
   *
   * `position` is what orders a day's posts, so the new one goes on the end.
   * Note it is the same column the pocket uses for park order: on a day it
   * means "how far down this day", parked it means "how far down the drawer".
   *
   * The id is minted here rather than by the database, which is what makes this
   * insert optimistic like every other mutation. It matters more here than
   * elsewhere: the row it replaces is the draft the `+` opened, so anything
   * less than an instant swap is either a 200ms hole in the table or the draft
   * and the real row on screen together.
   *
   * No in-flight guard like `setField`'s, and none is needed: a draft row shows
   * only its title, exactly as a blank day does, so it has one field to commit
   * and cannot race itself.
   */
  const addPost = useCallback(
    async (postDate: string, patch: Partial<Post>): Promise<Post | null> => {
      const position =
        postsRef.current.reduce(
          (max, p) => (p.post_date === postDate ? Math.max(max, p.position) : max),
          -1
        ) + 1
      const row: Post = {
        id: crypto.randomUUID(),
        board_id: boardId,
        post_date: postDate,
        position,
        title: '',
        script_link: null,
        person: '',
        finish_by: null,
        is_done: false,
        updated_at: new Date().toISOString(),
        ...patch,
      }
      setPosts((prev) => [...prev, row])
      const { error } = await supabase.from('posts').insert(row)
      // The one mutation here that rolls itself back. The others patch a row
      // that exists; this one would otherwise leave a post on the board that
      // no database ever heard of, and it would survive until a reload.
      if (error) {
        setPosts((prev) => prev.filter((p) => p.id !== row.id))
        return null
      }
      return row
    },
    [boardId]
  )

  /**
   * Move a post — or a whole day's worth of them, dragged by the day handle — to
   * another day. If that day is taken, everything on it is pushed one day later,
   * and so on until the run reaches an empty day — see `planPushDown`. Nothing
   * ever moves earlier.
   *
   * Returns the plan so the caller can flash the rows that moved and, if the
   * cascade ran off the end of the rendered window, widen it.
   */
  const movePost = useCallback(async (ids: string[], newDate: string): Promise<ShiftPlan> => {
    const plan = planPushDown(postsRef.current, ids, newDate)
    if (plan.moves.length === 0) return plan

    // One pass, so the person doing the dragging never sees an intermediate.
    // The movers are also renumbered from 0: retrieved from the pocket a post
    // still carries its park order, which on a day would put it below posts it
    // landed above. The planner assigns those numbers because it is the thing
    // that knows the target day was emptied first, leaving nothing to tie with.
    const byId = new Map(plan.moves.map((m) => [m.id, m]))
    setPosts((prev) =>
      prev.map((p) => {
        const move = byId.get(p.id)
        if (!move) return p
        return move.position === undefined
          ? { ...p, post_date: move.to }
          : { ...p, post_date: move.to, position: move.position }
      })
    )

    // Sequential, and in the plan's bottom-up order. Two temptations to resist:
    //
    //   Promise.all — fires them together, so another viewer's realtime feed can
    //   briefly show one day's post landed on another day's, which is a state
    //   the plan's bottom-up order exists to make impossible.
    //
    //   A batched upsert — one round trip, but it writes this client's whole
    //   snapshot of every row it touches, so a teammate mid-sentence in a Post
    //   title on one of these days would watch their keystrokes revert. Patch
    //   post_date and nothing else.
    //
    // There is no transaction behind PostgREST, so a browser dying mid-cascade
    // leaves a partial shift. An RPC would fix that; runs here are 1-3 rows.
    for (const move of plan.moves) {
      const patch: Partial<Post> =
        move.position === undefined
          ? { post_date: move.to }
          : { post_date: move.to, position: move.position }
      await supabase.from('posts').update(patch).eq('id', move.id)
    }

    return plan
  }, [])

  /**
   * Land posts *on* a day without displacing it — the join drop, aimed at the
   * pad that appears on an occupied day's last row while a drag is in flight.
   *
   * This is the one drop that deliberately doubles a day, so it is the one drop
   * that must not go through `planPushDown`: nothing is being pushed, and there
   * is therefore no cleared target to number the arrivals from. They append past
   * whatever is already there. A `position: 0` here would tie with an occupant
   * and leave `byStackOrder` breaking the tie on id — stable, but arbitrary, and
   * the two viewers would have agreed on an order nobody chose.
   *
   * Returns the dates whose contents changed, for the settle flash.
   */
  const joinPosts = useCallback(async (ids: string[], targetDate: string): Promise<string[]> => {
    const lifted = new Set(ids)
    const movers = postsRef.current.filter((p) => lifted.has(p.id)).sort(byStackOrder)
    if (movers.length === 0 || movers[0].post_date === targetDate) return []

    const base =
      postsRef.current.reduce(
        (max, p) => (p.post_date === targetDate && !lifted.has(p.id) ? Math.max(max, p.position) : max),
        -1
      ) + 1

    const patches = new Map(
      movers.map((mover, i) => [mover.id, { post_date: targetDate, position: base + i }])
    )
    setPosts((prev) => prev.map((p) => ({ ...p, ...(patches.get(p.id) ?? {}) })))

    // Sequential and single-field, for the same reasons as the cascade above.
    for (const [id, patch] of patches) {
      await supabase.from('posts').update(patch).eq('id', id)
    }

    const dates = new Set<string>([targetDate])
    for (const mover of movers) if (mover.post_date) dates.add(mover.post_date)
    return [...dates]
  }, [])

  /**
   * Park a post in the pocket: take its date away and change nothing else. The
   * script link, person, deadline and done state all ride along, so retrieving
   * it later restores the whole row rather than a title.
   *
   * A null date is the entire definition of unscheduled — there is no flag
   * column to keep in step. `position` carries the park order while a post is
   * parked, which is what keeps the pocket's list stable for everyone looking
   * at it, and goes back to meaning its order within a day on retrieval.
   *
   * Takes a list because a doubled day parks as one act, and the park positions
   * are counted off a single reading of the pocket. Looping over a one-id
   * version instead would re-read a max that the previous iteration's optimistic
   * update may or may not have landed in yet, and two posts would park on the
   * same number.
   */
  const unschedule = useCallback(
    async (ids: string[]) => {
      const lifted = new Set(ids)
      const movers = postsRef.current.filter((p) => lifted.has(p.id)).sort(byStackOrder)
      if (movers.length === 0) return
      const base =
        postsRef.current.reduce(
          (max, p) => (p.post_date === null && !lifted.has(p.id) ? Math.max(max, p.position) : max),
          -1
        ) + 1
      for (const [i, mover] of movers.entries()) {
        await updatePost(mover.id, { post_date: null, position: base + i })
      }
    },
    [updatePost]
  )

  const deletePost = useCallback(async (id: string) => {
    setPosts((prev) => prev.filter((p) => p.id !== id))
    await supabase.from('posts').delete().eq('id', id)
  }, [])

  return {
    posts,
    loading,
    setField,
    addPost,
    updatePost,
    movePost,
    joinPosts,
    unschedule,
    deletePost,
  }
}
