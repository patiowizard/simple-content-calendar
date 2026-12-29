export type Post = {
  id: string
  post_date: string | null
  position: number
  title: string
  person: string
  script_link: string | null
  finish_by: string | null
  is_done: boolean
}

export type Board = {
  title: string
  revision: number
  weeks: Record<string, string>
  posts: Post[]
}
