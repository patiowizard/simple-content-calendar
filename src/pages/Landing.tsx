import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { createBoard } from '../lib/boards'
import { MarkSmileIcon } from '../components/icons'

export function Landing() {
  const navigate = useNavigate()
  const [name, setName] = useState('')
  const [creating, setCreating] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const ready = name.trim().length > 0 && !creating

  async function create(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    if (!name.trim()) {
      setError('Give it a name first.')
      return
    }

    setCreating(true)
    const result = await createBoard(name)
    setCreating(false)

    if (result.error) {
      setError(result.error)
      return
    }

    const link = `${window.location.origin}/${result.token}`
    // The link is only knowable after the insert now — the token is minted
    // server-side of the decision, not derived from what was typed — so the
    // copy necessarily happens across an await. Safari may refuse it there;
    // that costs the copy, never the calendar, so it is caught and dropped and
    // the board's own copy pill is the recovery.
    try {
      await navigator.clipboard.writeText(link)
    } catch {
      /* no clipboard permission — the board page has a copy button */
    }

    navigate(`/${result.token}`)
  }

  return (
    <main className="landing">
      <div className="landing__plate">
        <h1 className="lockup">
          <MarkSmileIcon className="lockup__mark" />
          <span className="lockup__word">when2post</span>
        </h1>

        <p className="landing__lede">A simple content calendar.</p>
        <p className="landing__facts">No accounts. No invites. Just a shared, live link.</p>

        <form className="landing__form" onSubmit={create} noValidate>
          <div className="landing__field">
            <input
              id="calendar-name"
              className="landing__input"
              placeholder="Name your calendar"
              value={name}
              autoComplete="off"
              autoFocus
              aria-label="Name your calendar"
              aria-invalid={error ? true : undefined}
              onChange={(e) => { setName(e.target.value); setError(null) }}
            />
            <button type="submit" className="btn btn--primary" disabled={!ready}>
              {creating ? 'Creating…' : 'Create calendar and copy link'}
            </button>
          </div>

          {error && <p className="landing__error" role="alert">{error}</p>}
        </form>

        {/* Made-up rows, labelled as such. Never the real crew's names — this
            page is public and these would read as a live board. Drawn in the
            board's own idioms — header band, week caption, recessed day spine —
            rather than as a generic table, because the point is to show the
            thing you are about to get. */}
        <div className="preview" aria-hidden="true">
          <p className="preview__tag">What a week looks like — example</p>
          <div className="preview__head">
            <span>Post date</span><span>Post name</span><span>Who</span><span>Due date</span>
          </div>
          <p className="preview__week">Week of August 9th</p>
          <div className="preview__row">
            <span className="preview__day"><i>Sun</i><b>Aug 9th</b></span>
            <span>Sticky note teaser</span><span>Ada</span>
            <span className="preview__due">Sat, Aug 8th</span>
          </div>
          <div className="preview__row preview__row--band">
            <span className="preview__day"><i>Mon</i><b>Aug 10th</b></span>
            <span>Walking-in-front teaser</span><span>Bo</span>
            <span className="preview__done">Done</span>
          </div>
          <div className="preview__row">
            <span className="preview__day"><i>Tue</i><b>Aug 11th</b></span>
            <span>Basic pitch</span><span>Kit</span>
            <span>Sun, Aug 16th</span>
          </div>
        </div>
      </div>
    </main>
  )
}
