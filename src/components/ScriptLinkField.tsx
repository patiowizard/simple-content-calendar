import { useEffect, useState } from 'react'

interface Props {
  value: string | null
  onChange: (value: string) => void
}

export function ScriptLinkField({ value, onChange }: Props) {
  const [editing, setEditing] = useState(!value)
  const [draft, setDraft] = useState(value ?? '')
  const [focused, setFocused] = useState(false)
  const [copied, setCopied] = useState(false)
  // Only steal focus when *this* user chose to edit — an empty field sitting on
  // someone else's screen must not grab focus, or the guard below would wedge
  // it shut against incoming updates.
  const [grabFocus, setGrabFocus] = useState(false)

  // Pick up a link someone else pasted, unless we're mid-edit ourselves.
  useEffect(() => {
    if (focused) return
    setDraft(value ?? '')
    setEditing(!value)
    setGrabFocus(false)
  }, [value, focused])

  function save() {
    const trimmed = draft.trim()
    if (trimmed) {
      onChange(trimmed)
      setEditing(false)
    } else if (value) {
      setDraft(value)
      setEditing(false)
    }
  }

  async function copy() {
    if (!value) return
    await navigator.clipboard.writeText(value)
    setCopied(true)
    setTimeout(() => setCopied(false), 1200)
  }

  function open() {
    if (!value) return
    window.open(value, '_blank', 'noopener,noreferrer')
  }

  if (editing) {
    return (
      <input
        className="field-input link-input"
        placeholder="Paste script link…"
        value={draft}
        autoFocus={grabFocus}
        onChange={(e) => setDraft(e.target.value)}
        onFocus={() => setFocused(true)}
        onBlur={() => {
          setFocused(false)
          save()
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter') (e.target as HTMLInputElement).blur()
          if (e.key === 'Escape') {
            setDraft(value ?? '')
            setEditing(false)
          }
        }}
      />
    )
  }

  return (
    <div className="link-buttons">
      <button type="button" className="icon-btn" onClick={copy} title="Copy link">
        {copied ? '✓' : '⧉'}
      </button>
      <button type="button" className="icon-btn" onClick={open} title="Open link">
        ↗
      </button>
      <button
        type="button"
        className="icon-btn"
        title="Edit link"
        onClick={() => {
          setDraft(value ?? '')
          setGrabFocus(true)
          setEditing(true)
        }}
      >
        ✎
      </button>
    </div>
  )
}
