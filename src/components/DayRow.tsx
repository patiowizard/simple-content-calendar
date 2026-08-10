import { useDraggable, useDroppable } from '@dnd-kit/core'
import { dayParts, formatDayLabel } from '../lib/dates'
import { useSyncedField } from '../hooks/useSyncedField'
import { ScriptLinkField } from './ScriptLinkField'
import { FinishByField } from './FinishByField'
import { PersonField } from './PersonField'
import { CloseIcon, GripIcon, PlusIcon } from './icons'
import type { Post } from '../types'

interface Props {
  date: string
  post: Post | null
  /**
   * This row's place among the day's rows. A day usually emits one, but it
   * emits one per post once extras are added, and the droppable ids have to
   * stay unique — the day itself is carried in the droppable's data payload.
   */
  index: number
  /**
   * An unsaved row the `+` opened, living only on this screen until something
   * is typed into it. Nobody else's board has it.
   */
  isDraft: boolean
  isToday: boolean
  isPast: boolean
  /**
   * The alternating band. Passed in rather than left to `:nth-child`, because a
   * day that emits two rows would otherwise shift the stripe of every day under
   * it — and the two rows of one day have to share a band to read as one day.
   */
  banded: boolean
  /** First and last row of this day. The spine and the today rules span them. */
  isFirstOfDay: boolean
  isLastOfDay: boolean
  justMoved: boolean
  /**
   * Every post id on this date, in stack order. The first row of a day holding
   * more than one owns the day's handle and drags all of them; the rows below
   * keep a handle of their own, which is the only way to pull one back out.
   */
  dayPostIds: string[]
  /** This row's post is being dragged — either on its own or inside its day. */
  isDragSource: boolean
  /** The dragged post would land on this day — draw the insertion rule above it. */
  insertBefore: boolean
  /** This day's posts are in the run about to be pushed a day later. */
  shifting: boolean
  /**
   * A drag is in flight and this day could receive it *without* being pushed —
   * so offer the join pad. Decided by the board, which is the only place that
   * knows whether the drag started on this day.
   */
  joinTarget: boolean
  /** The drop would join this day. Set on every row of it, not just the pad's. */
  joining: boolean
  /** Hovering the day handle, so every row of the day can say it is going too. */
  onStackHover: ((date: string | null) => void) | null
  /** The day handle is under the cursor — mark every row it would carry. */
  stackHint: boolean
  /** Null on every row but the day's last, which is where the `+` lives. */
  onAddExtra: (() => void) | null
  /** Only ever set on a draft row: throw it away without writing anything. */
  onDiscardDraft: (() => void) | null
  onField: (patch: Partial<Post>) => void
  /**
   * Park this post without dragging it. Null on a row with no post — and on
   * narrow screens the control is hidden anyway, because the pocket is.
   */
  onUnschedule: (() => void) | null
  onClear: () => void
}

/**
 * Drop here to land *in* this day rather than pushing it down — the one drop
 * that deliberately doubles a day.
 *
 * A component of its own, rather than another `useDroppable` up in `DayRow`,
 * and that is load-bearing rather than tidiness. The id has to be the date,
 * because the date is what the drop means — but every row of a doubled day
 * would then register the same id, and the one that renders no pad would
 * register it with no node and therefore no rectangle. `pointerWithin` measures
 * rectangles, so the pad became unhittable and the drop fell through to the row
 * underneath and pushed: a legal-looking outcome, and completely silent.
 * Mounting the hook only where the pad exists keeps id and node together.
 */
function JoinPad({ date, label }: { date: string; label: string }) {
  const { setNodeRef, isOver } = useDroppable({
    id: `${date}#join`,
    data: { type: 'join', date },
  })
  return (
    <span
      ref={setNodeRef}
      className={`join-pad ${isOver ? 'join-pad--over' : ''}`}
      role="img"
      aria-label={`Drop here to add to ${label}`}
    >
      <PlusIcon />
      <span className="join-pad__label">Add to day</span>
    </span>
  )
}

export function DayRow({
  date,
  post,
  index,
  isDraft,
  isToday,
  isPast,
  banded,
  isFirstOfDay,
  isLastOfDay,
  justMoved,
  dayPostIds,
  isDragSource,
  insertBefore,
  shifting,
  joinTarget,
  joining,
  onStackHover,
  stackHint,
  onAddExtra,
  onDiscardDraft,
  onField,
  onUnschedule,
  onClear,
}: Props) {
  // The payload is what lets the drop handler tell a day from the pocket
  // without inferring it from the shape of the id — and now also what carries
  // the date, since several rows of one day each need an id of their own.
  const { setNodeRef: dropRef } = useDroppable({
    id: `${date}#${index}`,
    data: { type: 'day', date },
  })

  // The day's own handle, on its first row once there is more than one post.
  // The unit that moves has always been the day — the cascade pushes a day's
  // posts together — and this is the drag model finally agreeing with it.
  const isStackGrip = isFirstOfDay && dayPostIds.length > 1
  const { attributes, listeners, setNodeRef: dragRef } = useDraggable({
    id: post ? post.id : `empty:${date}#${index}`,
    disabled: !post,
    // The ids travel in the payload, never inferred from the active id: that is
    // one post even when the handle means the whole stack.
    data: { type: 'post', date, ids: isStackGrip ? dayPostIds : post ? [post.id] : [] },
  })

  const label = formatDayLabel(date)
  const { weekday, date: dayDate } = dayParts(date)
  const title = useSyncedField(post?.title ?? '', (value) => onField({ title: value }))

  // Where this row sits in its day, as one class rather than two booleans. It
  // drives both the unbroken spine and the today bracket, and being mutually
  // exclusive is what keeps those rules out of a specificity fight with the
  // drag states — see the composites in index.css.
  const dayPart = isFirstOfDay
    ? isLastOfDay
      ? 'day-row--day-solo'
      : 'day-row--day-top'
    : isLastOfDay
      ? 'day-row--day-end'
      : 'day-row--day-mid'

  const classes = [
    'day-row',
    dayPart,
    banded && 'day-row--band',
    isToday && 'day-row--today',
    isPast && !isToday && 'day-row--past',
    insertBefore && 'day-row--insert-before',
    shifting && 'day-row--shifting',
    // From the board, not from `joinOver`: the pad lives on the day's last row
    // but the thing being outlined is the whole day.
    joining && 'day-row--joining',
    stackHint && 'day-row--stack-hint',
    // Passed in rather than taken from dnd-kit's own `isDragging`, which is
    // true only for the row the handle is on. When that handle is the day's,
    // every row of the day is leaving and every row has to look like it.
    isDragSource && 'day-row--dragging',
    post && 'day-row--filled',
    isDraft && 'day-row--draft',
    justMoved && 'day-row--settled',
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <tr
      ref={(node) => {
        dropRef(node)
        dragRef(node)
      }}
      className={classes}
    >
      {/* The date is the ladder, not the cargo: a fixed slot the posts hang on.
          It is drawn as its own chip in the header's type, it carries no drag
          listeners, and it does not ghost out when the row's post is lifted.
          A day that holds more than one post writes its date once, on the first
          row; the rest continue the same recessed block with no rule across it,
          so the ladder still has one rung per day. */}
      <th scope="row" className="cell cell--day">
        {isFirstOfDay ? (
          <span className="day-slot">
            <span className="day-slot__wd">{weekday}</span>
            <span className="day-slot__date">{dayDate}</span>
          </span>
        ) : (
          <span className="sr-only">{label}, additional post</span>
        )}
        {/* Out in the page margin, not in the cell. Keeping it inside meant the
            Day column had to be wide enough for a word that appears on one row
            out of twenty-eight. */}
        {isToday && isFirstOfDay && <span className="today-mark">Today</span>}
        {/* Sits on the rule between this column and Post — it grabs the post,
            so it belongs on the seam, not inside the date. One per row, which
            is why a day's posts are separate <tr>s rather than one row with a
            rowspanned date: a merged date cell leaves the second post's handle
            nowhere to live.

            On a doubled day the first row's handle is the *day's*, and moves
            everything on it; the rows below keep an ordinary one, which is the
            only way to pull a single post back out of a stack. They are told
            apart by weight, by the count they announce, and by the fact that
            hovering the day handle lights every row it would take. */}
        <span className="day-grip-slot">
          {post && (
            <button
              type="button"
              className={`day-grip ${isStackGrip ? 'day-grip--stack' : ''}`}
              aria-label={
                isStackGrip
                  ? `Move all ${dayPostIds.length} posts on ${label} to another day`
                  : `Move ${title.value || 'this post'} to another day`
              }
              onPointerEnter={isStackGrip ? () => onStackHover?.(date) : undefined}
              onPointerLeave={isStackGrip ? () => onStackHover?.(null) : undefined}
              onFocus={isStackGrip ? () => onStackHover?.(date) : undefined}
              onBlur={isStackGrip ? () => onStackHover?.(null) : undefined}
              {...attributes}
              {...listeners}
            >
              <GripIcon />
              {isStackGrip && (
                <span className="day-grip__count" aria-hidden="true">
                  {dayPostIds.length}
                </span>
              )}
            </button>
          )}
        </span>
      </th>

      <td className="cell cell--post">
        <span className="post-cell">
          <input
            className="cell-input cell-input--post"
            // A single space keeps :placeholder-shown working so the overlaid
            // hint below can hide itself the moment anything is typed.
            placeholder={post || isDraft ? '—' : ' '}
            aria-label={
              post
                ? `Post for ${label}`
                : isDraft
                  ? `Extra post for ${label}`
                  : `Add a post for ${label}`
            }
            // Safe here and nowhere else: a draft row exists only on the screen
            // that opened it, so this can never fire on a bystander and wedge
            // their field's focus guard shut against incoming edits.
            autoFocus={isDraft}
            {...title}
            onBlur={(e) => {
              // Nothing typed, nothing written — the draft just goes away.
              // Checked before the commit, or a draft holding a single space
              // would count as a change and mint a blank post.
              if (isDraft && !e.target.value.trim()) {
                onDiscardDraft?.()
                return
              }
              title.onBlur()
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') (e.target as HTMLInputElement).blur()
              if (e.key === 'Escape' && isDraft) onDiscardDraft?.()
            }}
          />
          {!post && !isDraft && (
            <span className="post-hint" aria-hidden="true">
              <PlusIcon />
              Add post
            </span>
          )}
          {/* Grows leftward out of the cell's right edge, taking the width off
              the title rather than off the table. Only on a day that already
              has a post: an empty day is already an invitation to type. */}
          {onAddExtra && !joinTarget && (
            <button
              type="button"
              className="extra-add"
              aria-label={`Add an extra post on ${label}`}
              onClick={onAddExtra}
            >
              <PlusIcon />
              <span className="extra-add__label">Extra post</span>
            </button>
          )}
          {/* Takes the `+`'s slot, so nothing in the row moves when a drag
              starts and the affordance already means "another post on this
              day". Unlike every other drop target it exists only while a drag
              is in flight — the two are mutually exclusive above. */}
          {joinTarget && <JoinPad date={date} label={label} />}
        </span>
      </td>

      {/* A day starts by being named. Until it has a post there is nothing to
          link, assign or schedule — and a checkbox here would mint a titleless
          row nobody meant to create. A draft row is in exactly that state. */}
      <td className="cell cell--script">
        {post && (
          <ScriptLinkField
            value={post.script_link}
            label={label}
            onChange={(value) => onField({ script_link: value || null })}
          />
        )}
      </td>

      <td className="cell cell--person">
        {post && (
          <PersonField
            value={post.person ?? ''}
            label={label}
            onChange={(value) => onField({ person: value })}
          />
        )}
      </td>

      <td className="cell cell--finish">
        {post && (
          <>
            <FinishByField
              finishBy={post.finish_by}
              isDone={post.is_done}
              label={label}
              onChangeDate={(value) => onField({ finish_by: value })}
              onToggleDone={(done) => onField({ is_done: done })}
            />
            <span className="row-clear-slot">
              {/* Reaching the × is the moment you've decided this post is in
                  the wrong place — and most of the time "wrong place" means
                  "not yet", not "never". The popout offers the recoverable
                  version of the same intent, one hover before the destructive
                  one. It is the drag to the pocket without the drag. */}
              {onUnschedule && (
                <span className="row-park-out">
                  <button
                    type="button"
                    className="row-park"
                    aria-label={`Unschedule ${title.value || 'this post'} from ${label}`}
                    onClick={onUnschedule}
                  >
                    {/* "OR" carries the whole meaning: this is the alternative
                        to the × you are already pointing at, not a second
                        destructive act. Hidden from the label above, which
                        needs the plain verb and the post's name. */}
                    <span className="row-park__or" aria-hidden="true">
                      OR
                    </span>
                    Unschedule
                  </button>
                </span>
              )}
              <button
                type="button"
                className="row-clear"
                // Named by its post, not just its day: two rows on one day
                // would otherwise both announce "Clear August 12".
                aria-label={`Clear ${title.value ? `${title.value} on ${label}` : label}`}
                onClick={onClear}
              >
                <CloseIcon />
              </button>
            </span>
          </>
        )}
      </td>
    </tr>
  )
}
