import { useCallback, useEffect, useRef, useState } from 'react'
import { supabase } from '../lib/supabase'
import type { Post } from '../types'

export function usePosts(boardId: string) {
  const [posts, setPosts] = useState<Post[]>([])
  const [loading, setLoading] = useState(true)
  const postsRef = useRef<Post[]>([])
  postsRef.current = posts

  useEffect(() => {
    let cancelled = false

    async function load() {
      setLoading(true)
      const { data, error } = await supabase
        .from('posts')
        .select('*')
        .eq('board_id', boardId)
        .order('post_date', { ascending: true })
        .order('position', { ascending: true })
      if (!cancelled) {
        if (!error && data) setPosts(data as Post[])
        setLoading(false)
      }
    }
    load()

    const channel = supabase
      .channel(`posts-${boardId}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'posts', filter: `board_id=eq.${boardId}` },
        (payload) => {
          if (payload.eventType === 'INSERT') {
            const row = payload.new as Post
            setPosts((prev) => (prev.some((p) => p.id === row.id) ? prev : [...prev, row]))
          } else if (payload.eventType === 'UPDATE') {
            const row = payload.new as Post
            setPosts((prev) => prev.map((p) => (p.id === row.id ? row : p)))
          } else if (payload.eventType === 'DELETE') {
            const row = payload.old as Post
            setPosts((prev) => prev.filter((p) => p.id !== row.id))
          }
        }
      )
      .subscribe()

    return () => {
      cancelled = true
      supabase.removeChannel(channel)
    }
  }, [boardId])

  const addPost = useCallback(
    async (postDate: string) => {
      const existing = postsRef.current.filter((p) => p.post_date === postDate)
      const nextPosition = existing.length ? Math.max(...existing.map((p) => p.position)) + 1 : 0
      const { data, error } = await supabase
        .from('posts')
        .insert({ board_id: boardId, post_date: postDate, position: nextPosition })
        .select()
        .single()
      if (!error && data) {
        setPosts((prev) => (prev.some((p) => p.id === data.id) ? prev : [...prev, data as Post]))
      }
      return data as Post | null
    },
    [boardId]
  )

  const updatePost = useCallback(async (id: string, patch: Partial<Post>) => {
    setPosts((prev) => prev.map((p) => (p.id === id ? { ...p, ...patch } : p)))
    await supabase.from('posts').update(patch).eq('id', id)
  }, [])

  const movePost = useCallback(async (id: string, newDate: string) => {
    const current = postsRef.current.find((p) => p.id === id)
    if (!current || current.post_date === newDate) return
    const existing = postsRef.current.filter((p) => p.post_date === newDate)
    const nextPosition = existing.length ? Math.max(...existing.map((p) => p.position)) + 1 : 0
    setPosts((prev) =>
      prev.map((p) => (p.id === id ? { ...p, post_date: newDate, position: nextPosition } : p))
    )
    await supabase.from('posts').update({ post_date: newDate, position: nextPosition }).eq('id', id)
  }, [])

  const deletePost = useCallback(async (id: string) => {
    setPosts((prev) => prev.filter((p) => p.id !== id))
    await supabase.from('posts').delete().eq('id', id)
  }, [])

  return { posts, loading, addPost, updatePost, movePost, deletePost }
}
