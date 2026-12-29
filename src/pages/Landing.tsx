import { useState, type FormEvent } from 'react'
import { ArrowRight, CalendarDays, Check, Circle, FileText, GripVertical, RotateCcw } from 'lucide-react'
import { addDays, startOfWeek } from '../lib/dates'

const examples = [
  { title: 'Behind the scenes', person: 'Maya', color: 'mint', done: true },
  { title: 'Studio tour reel', person: 'Alex', color: 'peach', done: true },
  { title: 'Creator Q&A', person: 'Jules', color: 'lilac', done: false },
  { title: 'Editing tips carousel', person: 'Maya', color: 'mint', done: false },
  { title: 'Friday roundup', person: 'Alex', color: 'peach', done: false },
]

function Example() {
  const [rows, setRows] = useState(examples)
  const [dragging, setDragging] = useState<number>()
  const [over, setOver] = useState<number>()
  const [start] = useState(() => startOfWeek(new Date()))
  const format = (n: number) =>
    addDays(start, n).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
  return (
    <section className="sample" aria-label="Example calendar">
      <div className="sample-head">
        <strong>
          <CalendarDays /> Week of {start.toLocaleDateString('en-US', { month: 'long', day: 'numeric' })}
        </strong>
        {rows !== examples ? (
          <button onClick={() => setRows(examples)}>
            <RotateCcw />
            Reset example
          </button>
        ) : (
          <span>Example calendar</span>
        )}
      </div>
      <table>
        <thead>
          <tr>
            <th>Post date</th>
            <th>Post name</th>
            <th>Script</th>
            <th>Who</th>
            <th>Due date</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr
              key={row.title}
              className={i === over ? 'over' : ''}
              onDragOver={(event) => {
                event.preventDefault()
                setOver(i)
              }}
              onDrop={(event) => {
                event.preventDefault()
                if (dragging === undefined) return
                const next = rows.slice()
                next.splice(i, 0, ...next.splice(dragging, 1))
                setRows(next)
              }}
            >
              <td>
                <small>{['Mon', 'Tue', 'Wed', 'Thu', 'Fri'][i]}</small> {format(i + 1)}
              </td>
              <td>
                <span
                  draggable
                  onDragStart={(event) => {
                    setDragging(i)
                    event.dataTransfer.setData('text/plain', row.title)
                  }}
                  onDragEnd={() => {
                    setDragging(undefined)
                    setOver(undefined)
                  }}
                >
                  <GripVertical />
                  {row.title}
                </span>
              </td>
              <td>
                <FileText />
              </td>
              <td>
                <span>
                  <b className={'avatar ' + row.color}>{row.person[0]}</b>
                  {row.person}
                </span>
              </td>
              <td>
                <button
                  className={row.done ? 'complete' : ''}
                  aria-label={'Mark ' + row.title + (row.done ? ' unfinished' : ' done')}
                  aria-pressed={row.done}
                  onClick={() => setRows(rows.map((r) => (r === row ? { ...r, done: !r.done } : r)))}
                >
                  {row.done ? (
                    <>
                      <Check />
                      Done
                    </>
                  ) : (
                    <>
                      <Circle />
                      {format(i)}
                    </>
                  )}
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  )
}

export function Landing() {
  const [name, setName] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  async function create(event: FormEvent) {
    event.preventDefault()
    if (!name.trim()) return setError('Give your calendar a name first.')
    setBusy(true)
    try {
      const response = await fetch('/api/calendars', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: name.trim() }),
        signal: AbortSignal.timeout(12_000),
      })
      const result = await response.json()
      if (!response.ok) return setError(result.error)
      location.hash = result.token
    } catch {
      setError('Couldn’t create your calendar. Check your connection and try again.')
    } finally {
      setBusy(false)
    }
  }
  return (
    <main>
      <section className="hero">
        <h1>
          Plan your <em>posts.</em>
        </h1>
        <p>
          A shared content calendar for your team.
          <br className="phone" /> No accounts needed.
        </p>
        <form onSubmit={create}>
          <CalendarDays />
          <input
            aria-label="Calendar name"
            autoComplete="off"
            placeholder="Name your calendar"
            maxLength={60}
            value={name}
            onChange={(event) => {
              setName(event.target.value)
              setError('')
            }}
          />
          <button className="primary" disabled={busy}>
            {busy ? 'Creating…' : 'Create calendar'} <ArrowRight />
          </button>
        </form>
        {error && <p role="alert">{error}</p>}
      </section>
      <Example />
    </main>
  )
}
