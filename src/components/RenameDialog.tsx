import { useEffect, useRef, useState } from 'react'
import { cleanTitle, renameBoard } from '../lib/boards'

interface Props {
  boardId: string
  title: string
  /** Put the new name on screen now; the realtime echo confirms it later. */
  onRenamed: (title: string) => void
  onClose: () => void
}

/**
 * Renaming is now only a rename. It used to move the calendar's URL with it and
 * therefore retire every link already shared — so this dialog carried a warning
 * saying so, and `useBoard` carried a redirect to walk other viewers across.
 * Both are gone: the address is a token that has nothing to do with the name.
 *
 * It stays a dialog rather than an inline field because the title is shared
 * state and an inline field would need `useSyncedField` and a focus guard to
 * be safe. A dialog is local to whoever opened it, which is also what makes the
 * autofocus below legal — the same reason the draft row's is.
 */
export function RenameDialog({ boardId, title, onRenamed, onClose }: Props) {
  const [name, setName] = useState(title)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const input = useRef<HTMLInputElement>(null)

  useEffect(() => {
    input.current?.select()
  }, [])

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  async function save(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    setSaving(true)
    const result = await renameBoard(boardId, name)
    setSaving(false)

    if (result.error) {
      setError(result.error)
      return
    }

    // The same cleaning the write applied, so the masthead shows what actually
    // landed in the row rather than the raw keystrokes.
    onRenamed(cleanTitle(name))
    onClose()
  }

  return (
    <div className="modal" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose() }}>
      <form
        className="modal__panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="rename-heading"
        onSubmit={save}
        noValidate
      >
        <h2 className="modal__heading" id="rename-heading">Rename this calendar</h2>

        <input
          ref={input}
          className="landing__input modal__input"
          value={name}
          autoFocus
          autoComplete="off"
          aria-label="Calendar name"
          aria-invalid={error ? true : undefined}
          onChange={(e) => { setName(e.target.value); setError(null) }}
        />

        <p className="modal__hint">The link stays the same.</p>

        {error && <p className="landing__error" role="alert">{error}</p>}

        <div className="modal__actions">
          <button type="button" className="btn btn--ghost" onClick={onClose}>Cancel</button>
          <button type="submit" className="btn btn--primary" disabled={!name.trim() || saving}>
            {saving ? 'Saving…' : 'Save name'}
          </button>
        </div>
      </form>
    </div>
  )
}
