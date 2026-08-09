import { useCallback, useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import type { Week } from '../types'

export function useWeeks(boardId: string) {
  const [weeks, setWeeks] = useState<Record<string, Week>>({})

  useEffect(() => {
    let cancelled = false

    async function load() {
      const { data, error } = await supabase.from('weeks').select('*').eq('board_id', boardId)
      if (!cancelled && !error && data) {
        const map: Record<string, Week> = {}
        for (const w of data as Week[]) map[w.start_date] = w
        setWeeks(map)
      }
    }
    load()

    const channel = supabase
      .channel(`weeks-${boardId}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'weeks', filter: `board_id=eq.${boardId}` },
        (payload) => {
          if (payload.eventType === 'DELETE') {
            const row = payload.old as Week
            setWeeks((prev) => {
              const next = { ...prev }
              delete next[row.start_date]
              return next
            })
          } else {
            const row = payload.new as Week
            setWeeks((prev) => ({ ...prev, [row.start_date]: row }))
          }
        }
      )
      .subscribe()

    return () => {
      cancelled = true
      supabase.removeChannel(channel)
    }
  }, [boardId])

  const setWeekLabel = useCallback(
    async (startDate: string, label: string) => {
      setWeeks((prev) => ({
        ...prev,
        [startDate]: { ...(prev[startDate] ?? { id: '', board_id: boardId, start_date: startDate }), label },
      }))
      await supabase
        .from('weeks')
        .upsert({ board_id: boardId, start_date: startDate, label }, { onConflict: 'board_id,start_date' })
    },
    [boardId]
  )

  return { weeks, setWeekLabel }
}
