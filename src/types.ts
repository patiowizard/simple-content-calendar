export interface Board {
  id: string
  name: string
  /** What the creator typed, verbatim. Null on boards made before it was stored. */
  title: string | null
  created_at: string
}

export interface Week {
  id: string
  board_id: string
  start_date: string // ISO yyyy-mm-dd, Sunday
  label: string
}

export interface Post {
  id: string
  board_id: string
  /** ISO yyyy-mm-dd, or null when the post is unscheduled — parked in the pocket. */
  post_date: string | null
  /** Order among the posts sharing a day. While parked, order within the pocket. */
  position: number
  title: string
  script_link: string | null
  person: string
  finish_by: string | null
  is_done: boolean
  updated_at: string
}
