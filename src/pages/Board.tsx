import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { CalendarBoard } from '../components/CalendarBoard'
import { looksLikeUuid, titleFromSlug } from '../lib/slug'

interface Resolved {
  id: string
  name: string
  title: string | null
}

export function Board() {
  const { boardKey } = useParams<{ boardKey: string }>()
  const [board, setBoard] = useState<Resolved | null | undefined>(undefined)

  useEffect(() => {
    if (!boardKey) return
    let cancelled = false

    async function resolve(key: string) {
      // Named calendars are the norm; the uuid form keeps links minted before
      // names existed working.
      const column = looksLikeUuid(key) ? 'id' : 'name'
      const { data } = await supabase
        .from('boards')
        .select('id, name, title')
        .eq(column, key)
        .maybeSingle()
      if (!cancelled) setBoard((data as Resolved) ?? null)
    }
    resolve(boardKey)

    return () => {
      cancelled = true
    }
  }, [boardKey])

  if (!boardKey) return null

  if (board === undefined) {
    return (
      <main className="page">
        <div className="sheet sheet--loading" aria-live="polite">
          <span className="sr-only">Opening calendar</span>
          {Array.from({ length: 6 }, (_, i) => (
            <div className="skeleton-row" key={i} style={{ opacity: 1 - i * 0.13 }} />
          ))}
        </div>
      </main>
    )
  }

  if (board === null) {
    return (
      <main className="landing">
        <div className="landing__plate landing__plate--narrow">
          <h1 className="landing__title">No calendar at this link</h1>
          <p className="landing__lede">
            Nothing is named <span className="landing__slug">/{boardKey}</span>. Check the
            spelling, or make one under that name.
          </p>
          <Link className="btn btn--primary" to="/">Name a new calendar</Link>
        </div>
      </main>
    )
  }

  // The stored title is what the creator typed, casing and all. Only fall back
  // to re-casing the slug for boards made before titles were stored.
  const title =
    board.title?.trim() ||
    (looksLikeUuid(board.name || boardKey)
      ? 'Content Calendar'
      : titleFromSlug(board.name || boardKey))

  return <CalendarBoard boardId={board.id} title={title} path={`/${board.name || boardKey}`} />
}
