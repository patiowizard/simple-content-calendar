import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { CalendarBoard } from '../components/CalendarBoard'

export function Board() {
  const { boardId } = useParams<{ boardId: string }>()
  const [exists, setExists] = useState<boolean | null>(null)

  useEffect(() => {
    if (!boardId) return
    let cancelled = false
    supabase
      .from('boards')
      .select('id')
      .eq('id', boardId)
      .maybeSingle()
      .then(({ data }) => {
        if (!cancelled) setExists(!!data)
      })
    return () => {
      cancelled = true
    }
  }, [boardId])

  if (!boardId) return null
  if (exists === null) return <div className="board-loading">Loading…</div>
  if (exists === false) {
    return (
      <div className="not-found">
        <h2>Calendar not found</h2>
        <p>This link doesn't point to a calendar that exists.</p>
        <Link to="/">Create a new one</Link>
      </div>
    )
  }

  return <CalendarBoard boardId={boardId} />
}
