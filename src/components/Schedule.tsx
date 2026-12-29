import { useEffect, useRef, useState } from 'react'
import { useDraggable, useDroppable } from '@dnd-kit/core'
import { Ellipsis, GripVertical, Inbox, Plus, Trash2, X } from 'lucide-react'
import { dayParts, formatDayLabel, toISODate } from '../lib/dates'
import { Deadline, Field, Script } from './Fields'
import type { Dispatch } from '../hooks/useCalendar'
import type { Post } from '../types'

export type SelectPost = (post: Post) => void
type Actions = { dispatch: Dispatch; select: SelectPost }

function Grip({ post, ids }: { post: Post; ids: string[] }) {
  const { attributes, listeners, setNodeRef } = useDraggable({
    id: post.id,
    data: { ids, post },
  })
  return (
    <button
      ref={setNodeRef}
      {...attributes}
      {...listeners}
      className="grip"
      aria-label={ids.length > 1 ? 'Drag all ' + ids.length + ' posts' : 'Drag ' + post.title}
    >
      <GripVertical />
      {ids.length > 1 && <small>{ids.length}</small>}
    </button>
  )
}

function Join({ date }: { date: string }) {
  const drop = useDroppable({ id: 'join-' + date, data: { date, join: true } })
  return (
    <span ref={drop.setNodeRef} className={'join' + (drop.isOver ? ' over' : '')}>
      <Plus />
      Add to day
    </span>
  )
}

export function Day({
  date,
  posts,
  today,
  dragging,
  shifting,
  dispatch,
  select,
}: Actions & {
  date: string
  posts: Post[]
  today: string
  dragging?: Post
  shifting: boolean
}) {
  const [draft, setDraft] = useState(false)
  const { setNodeRef, isOver } = useDroppable({ id: date, data: { date } })
  const { weekday, date: day } = dayParts(date)
  const label = formatDayLabel(date)
  const classes = [date === today && 'today', isOver && 'over', shifting && 'shift']
    .filter(Boolean)
    .join(' ')
  const rows = posts.length && !draft ? posts : [...posts, null]
  return (
    <tbody ref={setNodeRef} className={classes}>
      {rows.map((post, i) => (
        <tr key={post?.id ?? 'new'}>
          <th scope="row">
            {!i && (
              <>
                <small>{weekday}</small> {day}
                {date === today && <b>Today</b>}
              </>
            )}
          </th>
          <td>
            <div className="post">
              {post && <Grip post={post} ids={i ? [post.id] : posts.map((p) => p.id)} />}
              <Field
                label={(post ? 'Post for ' : draft ? 'Extra post for ' : 'Add post for ') + label}
                value={post?.title ?? ''}
                placeholder={post ? 'Untitled post' : '+  Add post'}
                limit={240}
                autoFocus={draft && !post}
                cancel={() => setDraft(false)}
                save={(title) => {
                  if (post) dispatch({ type: 'edit', id: post.id, patch: { title } })
                  else if (title)
                    dispatch({ type: 'add', id: crypto.randomUUID(), date, title, extra: draft })
                  setDraft(false)
                }}
              />
              {post &&
                i === rows.length - 1 &&
                (dragging && dragging.post_date !== date ? (
                  <Join date={date} />
                ) : (
                  <button
                    className="icon"
                    aria-label={'Add another post on ' + label}
                    onClick={() => setDraft(true)}
                  >
                    <Plus />
                  </button>
                ))}
            </div>
          </td>
          <td>{post && <Script post={post} dispatch={dispatch} />}</td>
          <td>
            {post && (
              <Field
                label={'Person for ' + post.title}
                value={post.person}
                placeholder="Assign"
                limit={100}
                save={(person) => dispatch({ type: 'edit', id: post.id, patch: { person } })}
              />
            )}
          </td>
          <td>{post && <Deadline post={post} dispatch={dispatch} />}</td>
          <td>
            {post && (
              <button
                className="icon"
                aria-label={'Options for ' + post.title}
                onClick={() => select(post)}
              >
                <Ellipsis />
              </button>
            )}
          </td>
        </tr>
      ))}
    </tbody>
  )
}

export function Pocket({
  posts,
  select,
  dragging,
}: {
  posts: Post[]
  select: SelectPost
  dragging: boolean
}) {
  const [open, setOpen] = useState(false)
  const { setNodeRef, isOver } = useDroppable({ id: 'pocket', data: { date: null } })
  return (
    <aside ref={setNodeRef} className={'pocket' + (isOver ? ' over' : '')}>
      <button aria-expanded={open} onClick={() => setOpen(!open)}>
        <Inbox />
        {dragging ? 'Drop to unschedule' : 'Unscheduled'} <b>{posts.length}</b>
      </button>
      {open && (
        <div className="drawer">
          {!posts.length && <p>Drag a post here to set it aside.</p>}
          {posts.map((post) => (
            <div key={post.id}>
              <Grip post={post} ids={[post.id]} />
              <button onClick={() => select(post)}>
                {post.title || 'Untitled post'}
                <Ellipsis />
              </button>
            </div>
          ))}
        </div>
      )}
    </aside>
  )
}

export function Options({
  post,
  close,
  dispatch,
}: {
  post: Post
  close: () => void
  dispatch: Dispatch
}) {
  const modal = useRef<HTMLDialogElement>(null)
  const [date, setDate] = useState(() => post.post_date ?? toISODate(new Date()))
  const [join, setJoin] = useState(false)
  const [confirm, setConfirm] = useState(false)
  useEffect(() => {
    modal.current?.showModal()
  }, [])
  function move(to: string | null) {
    dispatch({ type: 'move', ids: [post.id], from: post.post_date, to, join })
    close()
  }
  return (
    <dialog
      ref={modal}
      onClose={close}
      onClick={(e) => {
        if (e.target === modal.current) close()
      }}
    >
      <article>
        <button className="icon close" aria-label="Close" onClick={close}>
          <X />
        </button>
        <h2>{post.title || 'Untitled post'}</h2>
        <label>
          Post date
          <input
            type="date"
            min="1000-01-01"
            max="9999-12-31"
            value={date}
            onChange={(e) => setDate(e.target.value)}
          />
        </label>
        <label>
          <input type="checkbox" checked={join} onChange={() => setJoin(!join)} /> Keep other posts on
          that day
        </label>
        <button
          className="primary"
          disabled={!date || date === post.post_date}
          onClick={() => move(date)}
        >
          Move post
        </button>
        {post.post_date && (
          <button onClick={() => move(null)}>
            <Inbox />
            Unschedule
          </button>
        )}
        <button
          className="danger"
          onClick={() => {
            if (!confirm) return setConfirm(true)
            dispatch({ type: 'remove', id: post.id })
            close()
          }}
        >
          <Trash2 />
          {confirm ? 'Confirm deletion' : 'Delete post'}
        </button>
      </article>
    </dialog>
  )
}
