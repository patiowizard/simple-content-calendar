import { useDraggable, useDroppable } from '@dnd-kit/core'
import { ChevronLeftIcon, ChevronRightIcon, CloseIcon, GripIcon } from './icons'
import type { Post } from '../types'

/**
 * The pocket: somewhere for a post to be that isn't a day.
 *
 * A post you've decided to make but not decided when to run had nowhere to
 * live — the calendar's only address is a date. Dragging one in here strips its
 * date and nothing else; the script link, the person, the deadline and the done
 * state all ride along and come back intact when you drag it out onto a day.
 *
 * It is closed and nearly invisible by default, because it is a holding area,
 * not a second view of the work. The board is the thing you read.
 *
 * It hangs off the table's right edge rather than the window's, so it reads as
 * part of the board instead of browser furniture, and it sticks as the page
 * scrolls the way the header band does. The rail spans the sheet, so the tab
 * also stops travelling when the table ends — it belongs to this table.
 */

export const POCKET_ID = 'pocket'

interface Props {
  /** Dateless posts, already ordered by park order. */
  posts: Post[]
  open: boolean
  onToggle: () => void
  onDelete: (id: string) => void
  /** A post is being dragged somewhere on the board right now. */
  dragActive: boolean
}

export function Pocket({ posts, open, onToggle, onDelete, dragActive }: Props) {
  const { setNodeRef, isOver } = useDroppable({ id: POCKET_ID, data: { type: 'pocket' } })

  const classes = [
    'pocket',
    open ? 'pocket--open' : 'pocket--closed',
    // Collision detection is pointerWithin, which tests the cursor against the
    // droppable's real rectangle. A closed sliver is about 26px of target, so
    // the tab has to grow into something aimable the moment a drag starts —
    // this class is load-bearing, not decoration.
    dragActive && !open && 'pocket--armed',
    isOver && 'pocket--over',
  ]
    .filter(Boolean)
    .join(' ')

  // The droppable ref goes on whichever surface is actually on screen, never on
  // the rail. dnd-kit measures the referenced node's rectangle, and the rail is
  // a 46px strip that neither state fills — the closed tab is inset within it
  // and the open panel overflows well past it.
  return (
    <aside className={classes} aria-label="Unscheduled posts">
      <div className="pocket__dock">
      {open ? (
        <div ref={setNodeRef} className="pocket__panel">
          <div className="pocket__head">
            <span className="pocket__label">Unscheduled</span>
            {posts.length > 0 && <span className="pocket__count">{posts.length}</span>}
            {/* An arrow, not a cross. The panel isn't being dismissed, it is
                being pushed back to the edge it came out of — and now that the
                items carry their own ×, a second cross here would read as
                "delete all of this". */}
            <button
              type="button"
              className="pocket__close"
              aria-label="Hide unscheduled posts"
              onClick={onToggle}
            >
              <ChevronRightIcon />
            </button>
          </div>

          {posts.length === 0 ? (
            /* Two ways in, one line each. It was a single wrapped sentence
               with an aside hung off it, in a box one row tall — the aside was
               the half people needed and it was the half that got clipped. */
            <ul className="pocket__empty">
              <li>Drag a post here.</li>
              <li>Or hover its row, then Unschedule.</li>
            </ul>
          ) : (
            <ul className="pocket__list">
              {posts.map((post) => (
                <PocketItem key={post.id} post={post} onDelete={onDelete} />
              ))}
            </ul>
          )}
        </div>
      ) : (
        <button
          ref={setNodeRef}
          type="button"
          className="pocket__tab"
          aria-label={
            posts.length === 0
              ? 'Show unscheduled posts'
              : `Show unscheduled posts, ${posts.length} parked`
          }
          onClick={onToggle}
        >
          <ChevronLeftIcon />
          <span className="pocket__tab-label">Unscheduled</span>
          {posts.length > 0 && <span className="pocket__count">{posts.length}</span>}
        </button>
      )}
      </div>
    </aside>
  )
}

/**
 * A parked post shows its name, a handle to grab it by, and a way to throw it
 * away. Nothing else — the rest of the row is still there, it just isn't
 * information you need while deciding what to schedule next.
 *
 * The title is plain text, not an input. That is what makes a teammate's edit
 * appear here with no focus-guard machinery: it simply re-renders from the
 * realtime echo. Don't turn it into a field without reading `useSyncedField`.
 */
function PocketItem({ post, onDelete }: { post: Post; onDelete: (id: string) => void }) {
  // No transform is applied from this hook, for the same reason DayRow ignores
  // it: the DragOverlay chip does the moving.
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: post.id,
    data: { type: 'post' },
  })

  const name = post.title || 'Untitled post'

  return (
    <li ref={setNodeRef} className={`pocket-item ${isDragging ? 'pocket-item--dragging' : ''}`}>
      <button
        type="button"
        className="pocket-item__grip"
        aria-label={`Move ${name} to a day`}
        {...attributes}
        {...listeners}
      >
        <GripIcon />
      </button>
      <span className="pocket-item__title">{name}</span>
      {/* The grip stays visible because dragging back out is the whole point of
          this drawer and an invisible handle wouldn't advertise it. Throwing the
          post away is the secondary, unrecoverable act, so it waits for hover —
          the same treatment the clear × gets on a day row. */}
      <button
        type="button"
        className="pocket-item__clear"
        aria-label={`Delete ${name}`}
        onClick={() => onDelete(post.id)}
      >
        <CloseIcon />
      </button>
    </li>
  )
}
