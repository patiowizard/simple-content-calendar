import { useRef, useState } from 'react'
import { Check, Circle, Copy, FilePlus2, FileText, Pencil } from 'lucide-react'
import { dueStatus, fromISODate } from '../lib/dates'
import type { Post } from '../types'
import type { Dispatch } from '../hooks/useCalendar'

export function Field({
  value,
  label,
  placeholder,
  save,
  limit,
  autoFocus,
  cancel,
}: {
  value: string
  label: string
  placeholder: string
  save: (value: string) => void
  limit: number
  autoFocus?: boolean
  cancel?: () => void
}) {
  const [draft, setDraft] = useState<string>()
  const cancelled = useRef(false)
  return (
    <input
      aria-label={label}
      title={value}
      placeholder={placeholder}
      autoFocus={autoFocus}
      maxLength={limit}
      value={draft ?? value}
      onChange={(event) => setDraft(event.target.value)}
      onBlur={() => {
        if (!cancelled.current && draft !== undefined && draft.trim() !== value) save(draft.trim())
        else cancel?.()
        setDraft(undefined)
        cancelled.current = false
      }}
      onKeyDown={(event) => {
        if (event.nativeEvent.isComposing) return
        if (event.key === 'Escape') cancelled.current = true
        if (event.key === 'Enter' || event.key === 'Escape') event.currentTarget.blur()
      }}
    />
  )
}

export function CopyButton({ value, label }: { value: string; label?: string }) {
  const [copied, setCopied] = useState(false)
  return (
    <button
      className={label ? 'primary' : 'icon'}
      aria-label={label ?? 'Copy script link'}
      title={label ?? 'Copy script link'}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(value)
          setCopied(true)
          setTimeout(() => setCopied(false), 1700)
        } catch {
          window.prompt('Copy this link', value)
        }
      }}
    >
      {copied ? <Check /> : <Copy />}
      {label && (copied ? 'Link copied' : label)}
    </button>
  )
}

type Props = { post: Post; dispatch: Dispatch }

export function Script({ post, dispatch }: Props) {
  const [editing, setEditing] = useState(false)
  const link = post.script_link
  if (editing)
    return (
      <Field
        label="Script link"
        placeholder="https://…"
        value={link ?? ''}
        limit={2048}
        autoFocus
        cancel={() => setEditing(false)}
        save={(url) => {
          setEditing(false)
          if (url && !/^[a-z][a-z0-9+.-]*:/i.test(url)) url = 'https://' + url
          if (url && (!URL.canParse(url) || !/^https?:\/\/[^/]+/i.test(url) || /\s/.test(url))) {
            window.alert('Paste a valid HTTP or HTTPS link.')
            return
          }
          dispatch({ type: 'edit', id: post.id, patch: { script_link: url || null } })
        }}
      />
    )
  return (
    <div className="script">
      {link && (
        <>
          <a
            className="icon"
            target="_blank"
            rel="noopener noreferrer"
            href={link}
            aria-label="Open script"
            title="Open script"
          >
            <FileText />
          </a>
          <CopyButton value={link} />
        </>
      )}
      <button
        className={link ? 'icon' : 'quiet'}
        aria-label={link ? 'Edit script' : 'Add script'}
        onClick={() => setEditing(true)}
      >
        {link ? (
          <Pencil />
        ) : (
          <>
            <FilePlus2 /> Add link
          </>
        )}
      </button>
    </div>
  )
}

export function Deadline({ post, dispatch }: Props) {
  const status = dueStatus(post.finish_by, post.is_done)
  const text = post.finish_by
    ? fromISODate(post.finish_by).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
    : 'Set date'
  const label =
    status === 'today'
      ? 'Today'
      : status === 'tomorrow'
        ? 'Tomorrow'
        : status === 'overdue'
          ? text + ' · Late'
          : text
  return (
    <div className={'deadline ' + status}>
      <button
        aria-pressed={post.is_done}
        aria-label={'Mark ' + post.title + (post.is_done ? ' unfinished' : ' done')}
        onClick={() => dispatch({ type: 'edit', id: post.id, patch: { is_done: !post.is_done } })}
      >
        {post.is_done ? (
          <span className="complete">
            <Check /> Done
          </span>
        ) : (
          <Circle />
        )}
      </button>
      {!post.is_done && (
        <label title={text}>
          {label}
          <input
            type="date"
            aria-label={'Due date for ' + post.title}
            value={post.finish_by ?? ''}
            min="1000-01-01"
            max="9999-12-31"
            onClick={(event) => {
              try {
                event.currentTarget.showPicker?.()
              } catch {
                /* native picker */
              }
            }}
            onChange={(event) => {
              if (event.target.validity.valid)
                dispatch({ type: 'edit', id: post.id, patch: { finish_by: event.target.value || null } })
            }}
          />
        </label>
      )}
    </div>
  )
}
