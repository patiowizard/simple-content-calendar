import { dueStatus } from '../lib/dates'

interface Props {
  finishBy: string | null
  isDone: boolean
  onChangeDate: (value: string | null) => void
  onToggleDone: (done: boolean) => void
}

export function FinishByField({ finishBy, isDone, onChangeDate, onToggleDone }: Props) {
  const status = dueStatus(finishBy, isDone)

  return (
    <div className={`finish-by finish-by--${status}`}>
      {isDone ? (
        <span className="done-badge">DONE</span>
      ) : (
        <input
          type="date"
          className="field-input date-input"
          value={finishBy ?? ''}
          onChange={(e) => onChangeDate(e.target.value || null)}
        />
      )}
      <button
        type="button"
        className={`done-toggle ${isDone ? 'done-toggle--on' : ''}`}
        title={isDone ? 'Mark not done' : 'Mark done'}
        onClick={() => onToggleDone(!isDone)}
      >
        {isDone ? '✓' : ''}
      </button>
    </div>
  )
}
