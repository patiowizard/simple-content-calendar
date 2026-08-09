import { useDraggable } from '@dnd-kit/core'
import { CSS } from '@dnd-kit/utilities'
import type { Post } from '../types'
import { useSyncedField } from '../hooks/useSyncedField'
import { ScriptLinkField } from './ScriptLinkField'
import { FinishByField } from './FinishByField'

interface Props {
  post: Post
  onUpdate: (patch: Partial<Post>) => void
  onDelete: () => void
}

export function PostCard({ post, onUpdate, onDelete }: Props) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({ id: post.id })
  const titleField = useSyncedField(post.title, (title) => onUpdate({ title }))
  const personField = useSyncedField(post.person, (person) => onUpdate({ person }))

  const style = {
    transform: CSS.Translate.toString(transform),
    opacity: isDragging ? 0.4 : 1,
  }

  return (
    <div ref={setNodeRef} style={style} className="post-card">
      <span className="drag-handle" {...attributes} {...listeners} title="Drag to move">
        ⠿
      </span>
      <button type="button" className="post-delete" title="Delete post" onClick={onDelete}>
        ×
      </button>
      <input className="field-input post-title" placeholder="Post title…" {...titleField} />
      <div className="post-row">
        <label className="post-label">Script</label>
        <ScriptLinkField value={post.script_link} onChange={(v) => onUpdate({ script_link: v })} />
      </div>
      <div className="post-row">
        <label className="post-label">Person</label>
        <input className="field-input" placeholder="Who's on it?" {...personField} />
      </div>
      <div className="post-row">
        <label className="post-label">Finish by</label>
        <FinishByField
          finishBy={post.finish_by}
          isDone={post.is_done}
          onChangeDate={(v) => onUpdate({ finish_by: v })}
          onToggleDone={(done) => onUpdate({ is_done: done })}
        />
      </div>
    </div>
  )
}
