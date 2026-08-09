import { useDroppable } from '@dnd-kit/core'
import { formatDayLabel, toISODate } from '../lib/dates'
import type { Post } from '../types'
import { PostCard } from './PostCard'

interface Props {
  date: string
  posts: Post[]
  onAdd: () => void
  onUpdate: (postId: string, patch: Partial<Post>) => void
  onDelete: (postId: string) => void
}

export function DateSlot({ date, posts, onAdd, onUpdate, onDelete }: Props) {
  const { setNodeRef, isOver } = useDroppable({ id: date })
  const isToday = date === toISODate(new Date())

  return (
    <div ref={setNodeRef} className={`date-slot ${isOver ? 'date-slot--over' : ''} ${isToday ? 'date-slot--today' : ''}`}>
      <div className="date-slot__date">{formatDayLabel(date)}</div>
      <div className="date-slot__content">
        {posts.map((post) => (
          <PostCard
            key={post.id}
            post={post}
            onUpdate={(patch) => onUpdate(post.id, patch)}
            onDelete={() => onDelete(post.id)}
          />
        ))}
        {posts.length === 0 && (
          <button type="button" className="add-post-btn" onClick={onAdd} title="Add a post">
            +
          </button>
        )}
      </div>
    </div>
  )
}
