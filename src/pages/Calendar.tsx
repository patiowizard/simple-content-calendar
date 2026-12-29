import { useEffect, useMemo, useState } from 'react'
import {
  DndContext,
  DragOverlay,
  MeasuringStrategy,
  PointerSensor,
  pointerWithin,
  useSensor,
  useSensors,
} from '@dnd-kit/core'
import { ChevronLeft, ChevronRight, Pencil, X } from 'lucide-react'
import { useCalendar } from '../hooks/useCalendar'
import {
  addDays,
  fromISODate,
  buildWeekGroups,
  formatWeekOf,
  startOfWeek,
  toISODate,
} from '../lib/dates'
import { byStackOrder, planPushDown } from '../lib/shift'
import { CopyButton, Field } from '../components/Fields'
import { Day, Options, Pocket } from '../components/Schedule'
import type { Post } from '../types'

type Drag = { ids: string[]; post: Post }

export function Calendar({ token }: { token: string }) {
  const { board, dispatch, status, error, clearError } = useCalendar(token)
  const [rename, setRename] = useState(false)
  const [selected, setSelected] = useState<Post>()
  const [offset, setOffset] = useState(0)
  const [count, setCount] = useState(4)
  const [drag, setDrag] = useState<Drag>()
  const [target, setTarget] = useState<string>()
  const [today, setToday] = useState(() => toISODate(new Date()))
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 5 } }))
  useEffect(() => {
    const timer = setInterval(() => setToday(toISODate(new Date())), 60_000)
    return () => clearInterval(timer)
  }, [])
  useEffect(() => {
    document.title = board?.title ? board.title + ' · when2post' : 'when2post'
    return () => {
      document.title = 'when2post'
    }
  }, [board?.title])
  const grouped = useMemo(() => {
    const groups = new Map<string | null, Post[]>()
    for (const post of board?.posts ?? []) {
      const posts = groups.get(post.post_date) ?? []
      posts.push(post)
      groups.set(post.post_date, posts)
    }
    for (const posts of groups.values()) posts.sort(byStackOrder)
    return groups
  }, [board?.posts])

  if (status === 'Missing')
    return (
      <main className="missing">
        <h1>Calendar not found</h1>
        <p>Check that you copied the whole link.</p>
        <a href="/">Create a calendar</a>
      </main>
    )
  if (!board)
    return (
      <main className="missing" role="status">
        {status}
      </main>
    )

  const weeks = buildWeekGroups(addDays(startOfWeek(fromISODate(today)), offset * 7), count)
  const shifting = new Set(
    drag && target
      ? planPushDown(board.posts, drag.ids, target)
          .moves.filter((m) => !drag.ids.includes(m.id))
          .map((m) => m.from)
      : [],
  )
  function finish() {
    setDrag(undefined)
    setTarget(undefined)
  }

  return (
    <main className="board">
      <div className="title">
        {rename ? (
          <Field
            autoFocus
            label="Calendar name"
            placeholder="Calendar name"
            limit={60}
            value={board.title}
            cancel={() => setRename(false)}
            save={(title) => {
              if (title) dispatch({ type: 'rename', title })
              setRename(false)
            }}
          />
        ) : (
          <h1>
            {board.title}
            <button className="icon" aria-label="Rename calendar" onClick={() => setRename(true)}>
              <Pencil />
            </button>
          </h1>
        )}
        <CopyButton label="Copy link" value={location.href} />
      </div>
      <p className="hint">Anyone with this link can edit. Bookmark it to come back.</p>
      <DndContext
        sensors={sensors}
        measuring={{ droppable: { strategy: MeasuringStrategy.Always } }}
        collisionDetection={(args) => {
          const hits = pointerWithin(args)
          const priority =
            hits.find((h) => h.id === 'pocket') ?? hits.find((h) => String(h.id).startsWith('join-'))
          return priority ? [priority] : hits
        }}
        onDragStart={(e) => setDrag(e.active.data.current as Drag)}
        onDragOver={(e) =>
          setTarget(e.over?.data.current?.join ? undefined : e.over?.data.current?.date)
        }
        onDragCancel={finish}
        onDragEnd={(event) => {
          finish()
          const dest = event.over?.data.current
          if (!dest || !drag || dest.date === drag.post.post_date) return
          if (dest.date && !dest.join) {
            const plan = planPushDown(board.posts, drag.ids, dest.date)
            if (plan.freeDay > weeks[count - 1].days[6]) setCount(count + 4)
          }
          dispatch({
            type: 'move',
            from: drag.post.post_date,
            to: dest.date,
            ids: drag.ids,
            join: !!dest.join,
          })
        }}
      >
        <div className="toolbar">
          <button aria-label="Previous week" onClick={() => setOffset(offset - 1)}>
            <ChevronLeft />
          </button>
          <button onClick={() => setOffset(0)}>Today</button>
          <button aria-label="Next week" onClick={() => setOffset(offset + 1)}>
            <ChevronRight />
          </button>
          <span role="status" className={status === 'Live' ? 'live' : ''}>
            {status}
          </span>
          <Pocket
            posts={grouped.get(null) ?? []}
            select={setSelected}
            dragging={!!drag?.post.post_date}
          />
        </div>
        <div className="sheet">
          <table className="ledger">
            <thead>
              <tr>
                <th>Post date</th>
                <th>Post name</th>
                <th>Script</th>
                <th>Who</th>
                <th>Due date</th>
                <th aria-label="Options" />
              </tr>
            </thead>
            {weeks.map((week) => [
              <tbody key={'week-' + week.startDate}>
                <tr>
                  <td colSpan={6}>
                    <div className="week">
                      <h2>{formatWeekOf(week.startDate)}</h2>
                      <Field
                        label={'Theme for ' + week.startDate}
                        placeholder="Add a theme"
                        value={board.weeks[week.startDate] ?? ''}
                        limit={160}
                        save={(note) => dispatch({ type: 'week', date: week.startDate, note })}
                      />
                    </div>
                  </td>
                </tr>
              </tbody>,
              ...week.days.map((date) => (
                <Day
                  key={date}
                  date={date}
                  posts={grouped.get(date) ?? []}
                  today={today}
                  dispatch={dispatch}
                  select={setSelected}
                  dragging={drag?.post}
                  shifting={shifting.has(date)}
                />
              )),
            ])}
          </table>
        </div>
        <DragOverlay dropAnimation={null}>
          {drag && (
            <div className="floating">
              {drag.ids.length > 1 ? drag.ids.length + ' posts' : drag.post.title || 'Untitled post'}
            </div>
          )}
        </DragOverlay>
      </DndContext>
      <button className="more" onClick={() => setCount(count + 4)}>
        Show 4 more weeks
      </button>
      {selected && <Options post={selected} close={() => setSelected(undefined)} dispatch={dispatch} />}
      {error && (
        <button className="toast" role="alert" onClick={clearError}>
          {error} <X />
        </button>
      )}
    </main>
  )
}
