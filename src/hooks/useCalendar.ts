import { useEffect, useRef, useState } from 'react'
import { changeBoard } from '../lib/calendar'
import type { Change } from '../../server/schema'
import type { Board } from '../types'

export type Dispatch = (change: Change) => void

export function useCalendar(token: string) {
  const [board, setBoard] = useState<Board>()
  const [status, setStatus] = useState('Opening…')
  const [error, setError] = useState('')
  const dispatch = useRef<Dispatch>(() => {})

  useEffect(() => {
    const abort = new AbortController()
    const headers = { Authorization: 'Bearer ' + token }
    let latest: Board | undefined
    let connected = false
    let sending = false
    const queue: { requestId: string; change: Change }[] = []
    const pause = () => new Promise((resolve) => setTimeout(resolve, 2500))

    function render() {
      if (abort.signal.aborted) return
      setStatus(!connected ? 'Reconnecting…' : queue.length ? 'Saving…' : 'Live')
      if (!latest) return
      let state = latest
      for (const item of queue) {
        // A poll may include our edit before the PATCH response arrives.
        // Only the server response decides whether it was rejected.
        try {
          state = changeBoard(state, item.change)
        } catch {
          /* await acknowledgement */
        }
      }
      setBoard(state)
    }

    async function send() {
      if (sending) return
      sending = true
      while (queue.length && !abort.signal.aborted) {
        try {
          const response = await fetch('/api/board', {
            method: 'PATCH',
            headers: { ...headers, 'Content-Type': 'application/json' },
            body: JSON.stringify(queue[0]),
            signal: AbortSignal.timeout(12_000),
            keepalive: true,
          })
          if (response.status >= 500 || response.status === 429) throw new Error()
          const data = await response.json()
          if (abort.signal.aborted) return
          if (!response.ok) setError('Change not saved. ' + data.error)
          else if (!latest || data.revision >= latest.revision) latest = data
          queue.shift()
          connected = true
          render()
        } catch {
          connected = false
          render()
          await pause()
        }
      }
      sending = false
    }

    async function watch() {
      if (!/^[\w-]{32}$/.test(token)) return setStatus('Missing')
      while (!abort.signal.aborted) {
        try {
          const url = '/api/board' + (latest ? '?after=' + latest.revision : '')
          const response = await fetch(url, {
            headers,
            signal: AbortSignal.any([abort.signal, AbortSignal.timeout(30_000)]),
          })
          if (response.status === 404) {
            if (!abort.signal.aborted) setStatus('Missing')
            return
          }
          if (!response.ok) throw new Error()
          if (response.status !== 204) {
            const result: Board = await response.json()
            if (!latest || result.revision > latest.revision) latest = result
          }
          connected = true
          render()
        } catch {
          if (abort.signal.aborted) return
          connected = false
          render()
          await pause()
        }
      }
    }

    dispatch.current = (change) => {
      queue.push({ change, requestId: crypto.randomUUID() })
      render()
      void send()
    }
    function warn(event: BeforeUnloadEvent) {
      if (queue.length) event.preventDefault()
    }
    window.addEventListener('beforeunload', warn)
    void watch()
    return () => {
      abort.abort()
      window.removeEventListener('beforeunload', warn)
    }
  }, [token])

  return {
    board,
    status,
    error,
    clearError: () => setError(''),
    dispatch: (change: Change) => dispatch.current(change),
  }
}
