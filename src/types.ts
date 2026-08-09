export interface Board {
  id: string
  name: string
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
  post_date: string // ISO yyyy-mm-dd
  position: number
  title: string
  script_link: string | null
  person: string
  finish_by: string | null
  is_done: boolean
  updated_at: string
}
