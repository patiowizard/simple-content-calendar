import { useState } from 'react'

interface Props {
  value: string | null
  onChange: (value: string) => void
}

export function ScriptLinkField({ value, onChange }: Props) {
  const [editing, setEditing] = useState(!value)
  const [draft, setDraft] = useState(value ?? '')
  const [copied, setCopied] = useState(false)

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
        autoFocus
        onChange={(e) => setDraft(e.target.value)}
        onBlur={save}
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
          setEditing(true)
        }}
      >
        ✎
      </button>
    </div>
  )
}
