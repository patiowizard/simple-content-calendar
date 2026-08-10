import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  DndContext,
  DragOverlay,
  type DragEndEvent,
  type DragOverEvent,
  type DragStartEvent,
  MeasuringStrategy,
  PointerSensor,
  pointerWithin,
  useSensor,
  useSensors,
} from '@dnd-kit/core'
import { usePosts } from '../hooks/usePosts'
import { useWeeks } from '../hooks/useWeeks'
import { buildWeekGroups, formatDayLabelShort, startOfWeek, toISODate } from '../lib/dates'
import { byStackOrder, planPushDown } from '../lib/shift'
import { DayRow } from './DayRow'
import { WeekCaption } from './WeekCaption'
import { Pocket } from './Pocket'
import { Banner } from './Banner'
import { RenameDialog } from './RenameDialog'
import { GripIcon, PencilIcon } from './icons'
import type { Post } from '../types'

const INITIAL_WEEKS = 4
const MORE_WEEKS = 4
const SETTLE_MS = 900

interface Props {
  boardId: string
  title: string
  path: string
  /** Applied the moment a rename succeeds, before the realtime echo lands. */
  onRenamed: (title: string) => void
}

export function CalendarBoard({ boardId, title, path, onRenamed }: Props) {
  const {
    posts,
    loading,
    setField,
    addPost,
    updatePost,
    movePost,
    joinPosts,
    unschedule,
    deletePost,
  } = usePosts(boardId)
  const { weeks, setWeekLabel } = useWeeks(boardId)
  const [weekCount, setWeekCount] = useState(INITIAL_WEEKS)
  // One drag can carry a whole day. `draggingIds` is the payload the handle
  // named; `draggingId` is still the row the chip is drawn from.
  const [draggingId, setDraggingId] = useState<string | null>(null)
  const [draggingIds, setDraggingIds] = useState<string[]>([])
  const [overDate, setOverDate] = useState<string | null>(null)
  // Over a join pad instead of a day. Mutually exclusive with `overDate` —
  // the two previews mean opposite things and must never show together.
  const [overJoin, setOverJoin] = useState<string | null>(null)
  const [hoveredStack, setHoveredStack] = useState<string | null>(null)
  // Days with an extra row open but not yet typed into. Local on purpose: the
  // `+` costs nothing and commits to nothing, so nobody else's board grows a
  // blank row because someone here clicked and thought better of it.
  const [drafts, setDrafts] = useState<ReadonlySet<string>>(() => new Set())
  const [pocketOpen, setPocketOpen] = useState(false)
  const [settled, setSettled] = useState<string[]>([])
  const settleTimer = useRef<number | undefined>(undefined)
  const scroller = useRef<HTMLDivElement>(null)
  const [atScrollEnd, setAtScrollEnd] = useState(true)

  const today = useMemo(() => toISODate(new Date()), [])
  const anchor = useMemo(() => startOfWeek(new Date()), [])
  const weekGroups = useMemo(() => buildWeekGroups(anchor, weekCount), [anchor, weekCount])

  // A day usually holds one post and can hold several — an extra is added
  // deliberately, through the row's `+`, never by a drop. Ordered by
  // `byStackOrder` because a day's order is shared state: it cannot come out of
  // whatever sequence the realtime channel happened to deliver.
  const postsByDate = useMemo(() => {
    const map: Record<string, Post[]> = {}
    for (const post of posts) {
      // A parked post has no date and belongs to no day. Without this it would
      // key in under the string "null" and claim a row that doesn't exist.
      if (post.post_date === null) continue
      ;(map[post.post_date] ??= []).push(post)
    }
    for (const stack of Object.values(map)) stack.sort(byStackOrder)
    return map
  }, [posts])

  const pocketPosts = useMemo(
    () => posts.filter((p) => p.post_date === null).sort((a, b) => a.position - b.position),
    [posts]
  )

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 4 } }))

  useEffect(() => () => window.clearTimeout(settleTimer.current), [])

  // The narrow-screen fade cue must switch off once there is nothing further
  // to the right, or it promises a column that isn't there.
  useEffect(() => {
    const el = scroller.current
    if (!el) return
    const check = () => setAtScrollEnd(el.scrollLeft + el.clientWidth >= el.scrollWidth - 1)
    check()
    el.addEventListener('scroll', check, { passive: true })
    window.addEventListener('resize', check)
    return () => {
      el.removeEventListener('scroll', check)
      window.removeEventListener('resize', check)
    }
  }, [loading])

  const flash = useCallback((dates: string[]) => {
    window.clearTimeout(settleTimer.current)
    setSettled(dates)
    settleTimer.current = window.setTimeout(() => setSettled([]), SETTLE_MS)
  }, [])

  const openDraft = useCallback((date: string) => {
    setDrafts((prev) => new Set(prev).add(date))
  }, [])

  const closeDraft = useCallback((date: string) => {
    setDrafts((prev) => {
      if (!prev.has(date)) return prev
      const next = new Set(prev)
      next.delete(date)
      return next
    })
  }, [])

  // What the drop would do, computed live from the same planner that will
  // execute it — so the rule and the tinted rows are a promise, not an estimate.
  // Over the pocket there is no day involved, so there is nothing to preview.
  const preview = useMemo(() => {
    if (draggingIds.length === 0 || !overDate) return null
    const plan = planPushDown(posts, draggingIds, overDate)
    if (plan.moves.length === 0) return null
    // Everything in the run except the movers themselves is a row about to be
    // pushed. A day holding two posts contributes two moves with the same
    // `from`; the set collapses them, and every row of that day is marked.
    const moving = new Set(draggingIds)
    const shifting = new Set(plan.moves.filter((m) => !moving.has(m.id)).map((m) => m.from))
    return { target: overDate, shifting }
  }, [draggingIds, overDate, posts])

  // The join pad sits inside the row droppable, so `pointerWithin` reports both
  // and the row wins on ordering. Whenever a join is under the cursor it is the
  // only thing the cursor can mean — the pad is small and has to be aimed at.
  // Note the base is still `pointerWithin` and not dnd-kit's rect default,
  // which lands a row below where you aimed.
  const collide = useCallback((args: Parameters<typeof pointerWithin>[0]) => {
    const hits = pointerWithin(args)
    const join = hits.find((h) => h.data?.droppableContainer.data.current?.type === 'join')
    return join ? [join] : hits
  }, [])

  function endDrag() {
    setDraggingId(null)
    setDraggingIds([])
    setOverDate(null)
    setOverJoin(null)
    setHoveredStack(null)
  }

  function handleDragEnd(event: DragEndEvent) {
    endDrag()
    const { active, over } = event
    if (!over) return
    // The handle says what it took: one post, or every post on its day.
    const movingIds = (active.data.current?.ids as string[] | undefined) ?? [String(active.id)]
    const movers = posts.filter((p) => movingIds.includes(p.id))
    if (movers.length === 0) return

    // Parking is not a move to a day, so it never touches the planner.
    if (over.data.current?.type === 'pocket') {
      const scheduled = movers.filter((p) => p.post_date !== null)
      if (scheduled.length === 0) return
      unschedule(scheduled.map((p) => p.id))
      // Open on drop: you just put something somewhere hidden, so show it
      // landing. That is the feedback — there is no separate flash for it.
      setPocketOpen(true)
      return
    }

    // Read off the payload, never off the id: a day emits one droppable per
    // row, so its ids are unique and the date is the thing they carry.
    const targetDate = over.data.current?.date as string | undefined
    if (!targetDate || movers[0].post_date === targetDate) return

    // A join lands *on* the day instead of displacing it, so it runs no cascade
    // and can never push anything past the rendered window.
    if (over.data.current?.type === 'join') {
      joinPosts(movingIds, targetDate).then((dates) => {
        if (dates.length > 0) flash(dates)
      })
      return
    }

    movePost(movingIds, targetDate).then((plan) => {
      if (plan.moves.length === 0) return
      flash(plan.dates)
      // A long cascade can push the last post past the final rendered day, where
      // it would silently vanish rather than move. Widen the window to keep it.
      const lastRendered = weekGroups[weekGroups.length - 1]?.days.at(-1) ?? ''
      if (plan.freeDay > lastRendered) setWeekCount((c) => c + MORE_WEEKS)
    })
  }

  const dragging = draggingId ? posts.find((p) => p.id === draggingId) ?? null : null

  if (loading) {
    return (
      <main className="page">
        <div className="sheet sheet--loading" aria-live="polite">
          <span className="sr-only">Loading calendar</span>
          {Array.from({ length: 6 }, (_, i) => (
            <div className="skeleton-row" key={i} style={{ opacity: 1 - i * 0.13 }} />
          ))}
        </div>
      </main>
    )
  }

  return (
    <main className="page">
      <Banner />
      <Masthead
        boardId={boardId}
        title={title}
        path={path}
        count={posts.length}
        onRenamed={onRenamed}
      />

      <DndContext
        sensors={sensors}
        collisionDetection={collide}
        // The join pads do not exist until a drag starts, and dnd-kit's default
        // measures droppables once at that moment — so they registered with no
        // rectangle and `pointerWithin` could never report one. Silent: the drop
        // simply falls through to the row underneath and pushes, which is a
        // legal-looking outcome. Measure continuously instead.
        measuring={{ droppable: { strategy: MeasuringStrategy.Always } }}
        onDragStart={(e: DragStartEvent) => {
          setDraggingId(String(e.active.id))
          setDraggingIds((e.active.data.current?.ids as string[] | undefined) ?? [String(e.active.id)])
          setHoveredStack(null)
        }}
        onDragOver={(e: DragOverEvent) => {
          const data = e.over?.data.current
          setOverDate(data?.type === 'day' ? (data.date as string) : null)
          setOverJoin(data?.type === 'join' ? (data.date as string) : null)
        }}
        onDragCancel={endDrag}
        onDragEnd={handleDragEnd}
      >
        <div className="sheet">
          <div
            ref={scroller}
            className={`sheet__scroll ${atScrollEnd ? 'sheet__scroll--end' : ''}`}
          >
          <table className="grid">
            <caption className="sr-only">
              {title} — one row per post, in date order. Drag a post by its handle to move it to
              another day.
            </caption>
            <colgroup>
              <col className="col-day" />
              <col className="col-post" />
              <col className="col-script" />
              <col className="col-person" />
              <col className="col-finish" />
            </colgroup>
            <thead>
              <tr>
                <th scope="col">Post date</th>
                <th scope="col">Post Name</th>
                <th scope="col">Script</th>
                <th scope="col">Who</th>
                <th scope="col">Due date</th>
              </tr>
            </thead>

            {weekGroups.map((group) => (
              <tbody key={group.startDate}>
                <tr className="week-head">
                  <td colSpan={5}>
                    <WeekCaption
                      startDate={group.startDate}
                      note={weeks[group.startDate]?.label ?? ''}
                      onChangeNote={(note) => setWeekLabel(group.startDate, note)}
                    />
                  </td>
                </tr>
                {group.days.map((date, dayIndex) => {
                  // A day emits one row per post, or one empty row if it has
                  // none, plus a draft row while its `+` is open. A day whose
                  // only post is deleted under an open draft emits just the
                  // draft — hence building the list rather than padding it.
                  const dayPosts = postsByDate[date] ?? []
                  const rows: { post: Post | null; isDraft: boolean }[] = dayPosts.map((post) => ({
                    post,
                    isDraft: false,
                  }))
                  if (drafts.has(date)) rows.push({ post: null, isDraft: true })
                  if (rows.length === 0) rows.push({ post: null, isDraft: false })

                  const dayPostIds = dayPosts.map((p) => p.id)
                  // Armed for the whole drag, like the pocket: a target you have
                  // to already know about is not a target. Not offered on the
                  // day the drag came off, where joining is a no-op.
                  const canJoin =
                    draggingIds.length > 0 &&
                    dayPosts.length > 0 &&
                    !dayPosts.some((p) => draggingIds.includes(p.id))

                  return rows.map((row, i) => (
                    <DayRow
                      key={row.post ? row.post.id : row.isDraft ? `${date}#draft` : date}
                      date={date}
                      post={row.post}
                      index={i}
                      isDraft={row.isDraft}
                      isToday={date === today}
                      isPast={date < today}
                      // The stripe belongs to the day, not to the row's place in
                      // the tbody — both rows of a doubled day carry the same one.
                      banded={dayIndex % 2 === 0}
                      isFirstOfDay={i === 0}
                      isLastOfDay={i === rows.length - 1}
                      justMoved={settled.includes(date)}
                      // The insertion rule marks a seam between days, so it goes
                      // on the day's top edge however many rows it has.
                      insertBefore={preview?.target === date && i === 0}
                      shifting={preview?.shifting.has(date) ?? false}
                      dayPostIds={dayPostIds}
                      isDragSource={!!row.post && draggingIds.includes(row.post.id)}
                      // The pad shares the `+`'s slot, so it goes where the `+`
                      // goes: the day's last row, and only once it has a post.
                      joinTarget={canJoin && !!row.post && i === rows.length - 1}
                      joining={overJoin === date}
                      onStackHover={setHoveredStack}
                      stackHint={hoveredStack === date}
                      onAddExtra={
                        row.post && i === rows.length - 1 ? () => openDraft(date) : null
                      }
                      onDiscardDraft={row.isDraft ? () => closeDraft(date) : null}
                      onField={(patch) => {
                        // By id once the post exists; by day only for the one
                        // case with no id yet. The draft's first commit is what
                        // turns it into a real post, and it swaps in the same
                        // render because addPost is optimistic.
                        if (row.post) updatePost(row.post.id, patch)
                        else if (row.isDraft) {
                          closeDraft(date)
                          addPost(date, patch)
                        } else setField(date, patch)
                      }}
                      // Same call the pocket drop makes, and it opens the
                      // drawer for the same reason: you just sent something
                      // somewhere hidden, so show it landing.
                      onUnschedule={
                        row.post
                          ? () => {
                              const id = row.post!.id
                              unschedule([id])
                              setPocketOpen(true)
                            }
                          : null
                      }
                      onClear={() => {
                        if (row.post) deletePost(row.post.id)
                      }}
                    />
                  ))
                })}
              </tbody>
            ))}
          </table>
          </div>

          {/* A child of .sheet, which is what makes it hang off the table's
              right edge and stop travelling when the table ends. It is a
              sibling of .sheet__scroll, not inside it — the horizontal scroller
              at narrow widths must not carry it. Keep it inside the DndContext
              or it silently never receives a drop. */}
          <Pocket
            posts={pocketPosts}
            open={pocketOpen}
            onToggle={() => setPocketOpen((o) => !o)}
            onDelete={deletePost}
            dragActive={draggingId !== null}
          />
        </div>

        <DragOverlay dropAnimation={{ duration: 160, easing: 'cubic-bezier(0.2, 0, 0, 1)' }}>
          {dragging && (
            <div className="drag-chip">
              <GripIcon />
              <span className="drag-chip__title">{dragging.title || 'Untitled post'}</span>
              {/* A stack is named by its first post and counted, rather than
                  stacking chips: what is moving is one thing — the day. */}
              {draggingIds.length > 1 && (
                <span className="drag-chip__count">+{draggingIds.length - 1}</span>
              )}
              {draggingIds.length === 1 && dragging.person && (
                <span className="drag-chip__person">{dragging.person}</span>
              )}
              <span className="drag-chip__from">
                {dragging.post_date
                  ? `${draggingIds.length > 1 ? 'whole day' : ''} from ${formatDayLabelShort(dragging.post_date)}`.trim()
                  : 'unscheduled'}
              </span>
            </div>
          )}
        </DragOverlay>
      </DndContext>

      <div className="sheet-foot">
        <button type="button" className="btn btn--ghost" onClick={() => setWeekCount((c) => c + MORE_WEEKS)}>
          Show {MORE_WEEKS} more weeks
        </button>
      </div>
    </main>
  )
}

function Masthead({
  boardId,
  title,
  path,
  count,
  onRenamed,
}: {
  boardId: string
  title: string
  path: string
  count: number
  onRenamed: (title: string) => void
}) {
  const [copied, setCopied] = useState(false)
  const [renaming, setRenaming] = useState(false)

  useEffect(() => {
    if (!copied) return
    const t = setTimeout(() => setCopied(false), 1600)
    return () => clearTimeout(t)
  }, [copied])

  return (
    <header className="masthead">
      {/* The title itself stays inert. Renaming hangs off its own pencil —
          hover-revealed like every other quiet control here — because a click
          on the heading is what people do to get out of a field. */}
      <div className="masthead__line">
        <h1 className="masthead__title">{title}</h1>
        <button
          type="button"
          className="masthead__rename"
          aria-label="Rename this calendar"
          title="Rename this calendar"
          onClick={() => setRenaming(true)}
        >
          <PencilIcon />
        </button>
      </div>

      {renaming && (
        <RenameDialog
          boardId={boardId}
          title={title}
          onRenamed={onRenamed}
          onClose={() => setRenaming(false)}
        />
      )}
      <p className="masthead__sub">
        {count === 0
          ? 'Empty so far. Click any Post cell and start typing — the row saves itself.'
          : 'Everyone with this link sees the same board, live. Drag a post by its handle to reschedule it.'}
      </p>
      <button
        type="button"
        className="share"
        onClick={async () => {
          await navigator.clipboard.writeText(window.location.href)
          setCopied(true)
        }}
      >
        <span className="share__path">{path}</span>
        <span className="share__action">{copied ? 'Link copied' : 'Copy link'}</span>
      </button>
    </header>
  )
}
