import { useRef, useState } from 'react'
import { useSyncedField } from '../hooks/useSyncedField'

interface Props {
  value: string
  label: string
  onChange: (value: string) => void
}

/**
 * The person cell. Two behaviours a plain input doesn't give you:
 *
 * Blurring rewinds the text to its start. Typing a long list of names leaves
 * the input scrolled to the end, so the cell would sit there showing "…and Sam"
 * — the least useful part of the value for scanning a column of names.
 *
 * Hovering a cell whose value is clipped floats the whole value above the row.
 * Only the hovered cell expands; the column keeps its width, so the table never
 * reflows under the cursor.
 */
export function PersonField({ value, label, onChange }: Props) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [clipped, setClipped] = useState(false)
  const field = useSyncedField(value, onChange)

  return (
    <span
      className="person-cell"
      // Measured on entry rather than on every render: the answer depends on
      // the rendered width, and this is the only moment it's about to matter.
      onMouseEnter={() => {
        const el = inputRef.current
        setClipped(!!el && el.scrollWidth > el.clientWidth)
      }}
      onMouseLeave={() => setClipped(false)}
    >
      <input
        ref={inputRef}
        className="cell-input"
        placeholder="—"
        aria-label={`Person on ${label}`}
        {...field}
        onBlur={(e) => {
          field.onBlur()
          e.target.scrollLeft = 0
        }}
        onKeyDown={(e) => { if (e.key === 'Enter') (e.target as HTMLInputElement).blur() }}
      />
      {clipped && (
        // Non-interactive, so the pointer stays on the input underneath: the
        // click still lands in the text and the hover never flickers off.
        <span className="person-full" aria-hidden="true">
          {field.value}
        </span>
      )}
    </span>
  )
}
