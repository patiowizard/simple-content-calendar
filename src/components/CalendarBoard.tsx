import { useEffect, useMemo, useState } from 'react'
import { DndContext, type DragEndEvent, PointerSensor, pointerWithin, useSensor, useSensors } from '@dnd-kit/core'
import { usePosts } from '../hooks/usePosts'
import { useWeeks } from '../hooks/useWeeks'
import { buildWeekGroups, defaultWeekLabel, startOfWeek } from '../lib/dates'
import { DateSlot } from './DateSlot'
import type { Post } from '../types'

const INITIAL_WEEKS = 4
const LOAD_MORE_WEEKS = 4

interface Props {
  boardId: string
}

export function CalendarBoard({ boardId }: Props) {
  const { posts, loading, addPost, updatePost, movePost, deletePost } = usePosts(boardId)
  const { weeks, setWeekLabel } = useWeeks(boardId)
  const [weekCount, setWeekCount] = useState(INITIAL_WEEKS)

  const anchor = useMemo(() => startOfWeek(new Date()), [])
  const weekGroups = useMemo(() => buildWeekGroups(anchor, weekCount), [anchor, weekCount])

  const postsByDate = useMemo(() => {
    const map: Record<string, Post[]> = {}
    for (const post of posts) {
      if (!map[post.post_date]) map[post.post_date] = []
      map[post.post_date].push(post)
    }
    for (const date in map) map[date].sort((a, b) => a.position - b.position)
    return map
  }, [posts])

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 4 } }))

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event
    if (!over) return
    const postId = active.id as string
    const targetDate = over.id as string
    movePost(postId, targetDate)
  }

  if (loading) return <div className="board-loading">Loading calendar…</div>

  return (
    <DndContext sensors={sensors} collisionDetection={pointerWithin} onDragEnd={handleDragEnd}>
      <div className="calendar-board">
        <div className="board-header-row">
          <div className="board-header-cell board-header-cell--week">Week</div>
          <div className="board-header-cell">Day to Post &amp; Post Details</div>
        </div>
        {weekGroups.map((group, index) => (
          <div className="week-group" key={group.startDate}>
            <WeekLabel
              label={weeks[group.startDate]?.label ?? defaultWeekLabel(index)}
              onChange={(label) => setWeekLabel(group.startDate, label)}
            />
            <div className="week-days">
              {group.days.map((date) => (
                <DateSlot
                  key={date}
                  date={date}
                  posts={postsByDate[date] ?? []}
                  onAdd={() => addPost(date)}
                  onUpdate={(id, patch) => updatePost(id, patch)}
                  onDelete={(id) => deletePost(id)}
                />
              ))}
            </div>
          </div>
        ))}
        <button type="button" className="load-more-btn" onClick={() => setWeekCount((c) => c + LOAD_MORE_WEEKS)}>
          Load more weeks
        </button>
      </div>
    </DndContext>
  )
}

function WeekLabel({ label, onChange }: { label: string; onChange: (label: string) => void }) {
  const [value, setValue] = useState(label)
  const [editing, setEditing] = useState(false)

  useEffect(() => {
    if (!editing) setValue(label)
  }, [label, editing])

  return (
    <div className="week-label">
      <textarea
        className="week-label__input"
        value={value}
        onFocus={() => setEditing(true)}
        onChange={(e) => setValue(e.target.value)}
        onBlur={() => {
          setEditing(false)
          if (value !== label) onChange(value)
        }}
      />
    </div>
  )
}
