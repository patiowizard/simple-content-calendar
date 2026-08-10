import { Link, useParams } from 'react-router-dom'
import { CalendarBoard } from '../components/CalendarBoard'
import { useBoard } from '../hooks/useBoard'

export function Board() {
  const { boardKey } = useParams<{ boardKey: string }>()
  const { board, applyRename } = useBoard(boardKey)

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
          {/* No "check the spelling" — a link is pasted, not typed, and a path
              nobody can guess is not one anybody mistypes into. */}
          <p className="landing__lede">
            Nothing lives at <span className="landing__slug">/{boardKey}</span>. The link may be
            incomplete, or the calendar may have been deleted.
          </p>
          <Link className="btn btn--primary" to="/">Make a new calendar</Link>
        </div>
      </main>
    )
  }

  // The title is what the creator typed, casing and all. It can't be recovered
  // from the path any more — the path is a random token — so a board without
  // one just says so.
  const title = board.title?.trim() || 'Untitled calendar'

  return (
    <CalendarBoard
      boardId={board.id}
      title={title}
      path={`/${board.name}`}
      onRenamed={applyRename}
    />
  )
}
