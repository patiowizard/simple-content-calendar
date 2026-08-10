import { useCallback, useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'

export interface ResolvedBoard {
  id: string
  name: string
  title: string | null
}

/**
 * Resolve one calendar from the path, and keep watching it.
 *
 * `boards.name` holds the path token. It is minted once and never changes, so
 * unlike the previous scheme there is nothing here that has to notice the path
 * going stale and walk the address bar across — renaming touches `title` only.
 * The subscription is what makes a rename appear on everyone else's masthead
 * without a reload, the same way every other edit here does.
 *
 * Returns the board and a way to apply a rename locally. That second half is
 * not optional: a rename used to navigate, and the navigation is what re-read
 * the row and put the new name on screen. Without it the renamer would sit
 * looking at the old title until the echo came back — and if `boards` is not in
 * the realtime publication, until they reloaded. Local first, echo reconciles,
 * the same shape as every other mutation here.
 *
 * `undefined` means still resolving; `null` means there is nothing at this path.
 */
export function useBoard(boardKey: string | undefined) {
  const [board, setBoard] = useState<ResolvedBoard | null | undefined>(undefined)

  useEffect(() => {
    if (!boardKey) return
    let cancelled = false

    async function resolve(key: string) {
      const { data } = await supabase
        .from('boards')
        .select('id, name, title')
        .eq('name', key)
        .maybeSingle()
      if (!cancelled) setBoard((data as ResolvedBoard) ?? null)
    }
    resolve(boardKey)

    return () => {
      cancelled = true
    }
  }, [boardKey])

  const boardId = board?.id
  useEffect(() => {
    if (!boardId) return
    const channel = supabase
      .channel(`board-${boardId}`)
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'boards', filter: `id=eq.${boardId}` },
        (payload) => setBoard(payload.new as ResolvedBoard)
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [boardId])

  const applyRename = useCallback((title: string) => {
    setBoard((prev) => (prev ? { ...prev, title } : prev))
  }, [])

  return { board, applyRename }
}
