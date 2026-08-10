import { useEffect, useRef, useState } from 'react'
import { dueStatus, formatDayLabelShort } from '../lib/dates'
import { CheckIcon } from './icons'

interface Props {
  finishBy: string | null
  isDone: boolean
  label: string
  onChangeDate: (value: string | null) => void
  onToggleDone: (done: boolean) => void
}

/**
 * The real deadline. Due-soon/overdue is shown only as the box's colour.
 */
export function FinishByField({ finishBy, isDone, label, onChangeDate, onToggleDone }: Props) {
  const status = dueStatus(finishBy, isDone)
  const [picking, setPicking] = useState(false)
  const input = useRef<HTMLInputElement>(null)

  // Only opens from this user's own click, so it can't steal a teammate's focus.
  useEffect(() => {
    if (!picking) return
    input.current?.focus()
    // Chromium refuses showPicker without user activation; focus alone is a fine
    // outcome, so a refusal must not take the render down with it.
    try {
      input.current?.showPicker?.()
    } catch {
      /* keyboard entry still works */
    }
  }, [picking])

  return (
    <div className={`finish-by finish-by--${status}`}>
      <button
        type="button"
        role="checkbox"
        aria-checked={isDone}
        className={`done-box ${isDone ? 'done-box--on' : ''}`}
        aria-label={isDone ? `Mark ${label} not finished` : `Mark ${label} finished`}
        onClick={() => onToggleDone(!isDone)}
      >
        {isDone ? <CheckIcon /> : null}
      </button>

      {isDone ? (
        <span className="done-flag">Done</span>
      ) : picking ? (
        <input
          ref={input}
          type="date"
          className="cell-input cell-input--date"
          value={finishBy ?? ''}
          aria-label={`Finish ${label} by`}
          onChange={(e) => onChangeDate(e.target.value || null)}
          onBlur={() => setPicking(false)}
          onKeyDown={(e) => { if (e.key === 'Enter' || e.key === 'Escape') setPicking(false) }}
        />
      ) : (
        <button
          type="button"
          className={`finish-trigger ${finishBy ? '' : 'finish-trigger--empty'}`}
          onClick={() => setPicking(true)}
          aria-label={finishBy ? `Finish ${label} by ${formatDayLabelShort(finishBy)}` : `Set a finish date for ${label}`}
        >
          {finishBy ? formatDayLabelShort(finishBy) : 'Set date'}
        </button>
      )}
    </div>
  )
}
