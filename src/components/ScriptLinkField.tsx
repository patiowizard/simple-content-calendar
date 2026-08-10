import { useEffect, useRef, useState } from 'react'
import { CopyIcon, OpenIcon, PencilIcon, CheckIcon } from './icons'

interface Props {
  value: string | null
  label: string
  onChange: (value: string) => void
}

/**
 * The script link never renders as a URL — in a planning table the address is
 * noise. Filled, it is three actions; empty, it is one quiet affordance.
 */
export function ScriptLinkField({ value, label, onChange }: Props) {
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(value ?? '')
  const [copied, setCopied] = useState(false)
  const focused = useRef(false)

  // Pick up a link someone else pasted, unless we're mid-edit ourselves.
  useEffect(() => {
    if (focused.current) return
    setDraft(value ?? '')
  }, [value])

  useEffect(() => {
    if (!copied) return
    const t = setTimeout(() => setCopied(false), 1400)
    return () => clearTimeout(t)
  }, [copied])

  function save() {
    const trimmed = draft.trim()
    setEditing(false)
    if (trimmed !== (value ?? '')) onChange(trimmed)
  }

  if (editing) {
    return (
      <input
        className="cell-input cell-input--link"
        placeholder="Paste script link"
        value={draft}
        // Safe: `editing` only becomes true from this user's own click, so an
        // idle field on someone else's screen can never steal their focus.
        autoFocus
        aria-label={`Script link for ${label}`}
        onChange={(e) => setDraft(e.target.value)}
        onFocus={() => { focused.current = true }}
        onBlur={() => { focused.current = false; save() }}
        onKeyDown={(e) => {
          if (e.key === 'Enter') (e.target as HTMLInputElement).blur()
          if (e.key === 'Escape') {
            setDraft(value ?? '')
            focused.current = false
            setEditing(false)
          }
        }}
      />
    )
  }

  if (!value) {
    return (
      <button
        type="button"
        className="link-add"
        onClick={() => { setDraft(''); setEditing(true) }}
        aria-label={`Add a script link for ${label}`}
      >
        Add Link
      </button>
    )
  }

  return (
    <div className="link-actions">
      <button
        type="button"
        className={`icon-btn ${copied ? 'icon-btn--confirmed' : ''}`}
        onClick={async () => {
          await navigator.clipboard.writeText(value)
          setCopied(true)
        }}
        aria-label={copied ? 'Script link copied' : `Copy script link for ${label}`}
      >
        {copied ? <CheckIcon /> : <CopyIcon />}
      </button>
      <button
        type="button"
        className="icon-btn"
        onClick={() => window.open(value, '_blank', 'noopener,noreferrer')}
        aria-label={`Open script for ${label} in a new tab`}
      >
        <OpenIcon />
      </button>
      <button
        type="button"
        className="icon-btn"
        onClick={() => { setDraft(value); setEditing(true) }}
        aria-label={`Replace script link for ${label}`}
      >
        <PencilIcon />
      </button>
    </div>
  )
}
