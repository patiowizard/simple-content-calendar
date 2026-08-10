import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { isReservedSlug, slugify } from '../lib/slug'
import { LeafIcon } from '../components/icons'

export function Landing() {
  const navigate = useNavigate()
  const [name, setName] = useState('')
  const [creating, setCreating] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const slug = useMemo(() => slugify(name), [name])
  const ready = slug.length > 0 && !creating

  async function create(e: React.FormEvent) {
    e.preventDefault()
    setError(null)

    if (!slug) {
      setError('Give it a name first — at least one letter or number.')
      return
    }
    if (isReservedSlug(slug)) {
      setError(`"${slug}" is reserved by the app. Try something else.`)
      return
    }

    setCreating(true)
    const { data: taken } = await supabase.from('boards').select('id').eq('name', slug).maybeSingle()
    if (taken) {
      setCreating(false)
      setError('That name is already in use. Pick a different one.')
      return
    }

    const { error: insertError } = await supabase.from('boards').insert({ name: slug, title: name.trim() }).select().single()
    setCreating(false)

    if (insertError) {
      // 23505 = unique violation, i.e. someone claimed the name a moment ago.
      setError(
        insertError.code === '23505'
          ? 'That name is already in use. Pick a different one.'
          : "Couldn't create that calendar. Check your connection and try again."
      )
      return
    }

    navigate(`/${slug}`)
  }

  return (
    <main className="landing">
      <div className="landing__plate">
        <span className="landing__mark" aria-hidden="true"><LeafIcon /></span>
        <h1 className="landing__title">Content Calendar</h1>
        <p className="landing__lede">
          Name a calendar and the name becomes its address. Anyone you send that link to
          can read and edit it live — no accounts, no invites.
        </p>

        <form className="landing__form" onSubmit={create} noValidate>
          <label className="landing__label" htmlFor="calendar-name">Name this calendar</label>
          <div className="landing__field">
            <input
              id="calendar-name"
              className="landing__input"
              placeholder="e.g. Build To Do"
              value={name}
              autoComplete="off"
              autoFocus
              aria-describedby="calendar-name-hint"
              aria-invalid={error ? true : undefined}
              onChange={(e) => { setName(e.target.value); setError(null) }}
            />
            <button type="submit" className="btn btn--primary" disabled={!ready}>
              {creating ? 'Creating…' : 'Create calendar'}
            </button>
          </div>

          <p className="landing__hint" id="calendar-name-hint">
            {slug ? (
              <>Its link will be <span className="landing__slug">/{slug}</span></>
            ) : (
              'Its link will be this name, lowercased and hyphenated.'
            )}
          </p>

          {error && <p className="landing__error" role="alert">{error}</p>}
        </form>

        {/* Made-up rows, labelled as such. Never the real crew's names — this
            page is public and these would read as a live board. */}
        <div className="preview">
          <p className="preview__tag">What a week looks like — example</p>
          <div className="preview__row preview__row--head" aria-hidden="true">
            <span>Day to Post</span><span>Post</span><span>Person</span><span>Finish by</span>
          </div>
          <div className="preview__row" aria-hidden="true">
            <span>Sunday, Aug 9th</span><span>Sticky note teaser</span><span>Ada</span>
            <span className="preview__due">Sat, Aug 8th</span>
          </div>
          <div className="preview__row" aria-hidden="true">
            <span>Monday, Aug 10th</span><span>Walking-in-front teaser</span><span>Bo</span>
            <span className="preview__done">Done</span>
          </div>
          <div className="preview__row" aria-hidden="true">
            <span>Tuesday, Aug 11th</span><span>Basic pitch</span><span>Kit</span><span>Sun, Aug 16th</span>
          </div>
        </div>
      </div>
    </main>
  )
}
