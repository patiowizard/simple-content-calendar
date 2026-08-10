import { useEffect, useRef, useState } from 'react'
import { formatWeekOf } from '../lib/dates'

interface Props {
  startDate: string
  note: string
  onChangeNote: (note: string) => void
}

/**
 * Floating caption over a week's block of rows. Deliberately not a table cell —
 * a seven-row-tall merged cell holding two words was the worst thing about the
 * document this replaces.
 */
export function WeekCaption({ startDate, note, onChangeNote }: Props) {
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(note)
  const input = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (!editing) setDraft(note)
  }, [note, editing])

  useEffect(() => {
    if (editing) input.current?.focus()
  }, [editing])

  const heading = formatWeekOf(startDate)

  return (
    <div className="week-caption">
      <h2 className="week-of">{heading}</h2>
      {editing ? (
        <input
          ref={input}
          className="week-note__input"
          value={draft}
          placeholder="Theme for the week"
          aria-label={`Theme for ${heading}`}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={() => {
            setEditing(false)
            if (draft.trim() !== note) onChangeNote(draft.trim())
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter') (e.target as HTMLInputElement).blur()
            if (e.key === 'Escape') { setDraft(note); setEditing(false) }
          }}
        />
      ) : (
        <button
          type="button"
          className={`week-note ${note ? '' : 'week-note--empty'}`}
          onClick={() => setEditing(true)}
          aria-label={note ? `Edit theme for ${heading}` : `Add a theme for ${heading}`}
        >
          {note || 'Add a theme'}
        </button>
      )}
      {/* Runs from the end of the caption's text to the plate's right edge, on
          the text's own baseline — a table-of-contents leader. It carries no
          information; it exists because the caption is one short line over a
          very wide block and the run of empty plate to its right was the widest
          unstructured space on the page. */}
      <span className="week-rule" aria-hidden="true" />
    </div>
  )
}
