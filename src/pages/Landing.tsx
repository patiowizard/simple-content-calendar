import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'

export function Landing() {
  const navigate = useNavigate()
  const [creating, setCreating] = useState(false)

  async function createCalendar() {
    setCreating(true)
    const { data, error } = await supabase.from('boards').insert({}).select().single()
    setCreating(false)
    if (!error && data) {
      navigate(`/c/${data.id}`)
    }
  }

  return (
    <div className="landing">
      <h1>Content Calendar</h1>
      <p>Create a shareable content calendar. Anyone with the link can view and edit it live.</p>
      <button type="button" className="create-btn" onClick={createCalendar} disabled={creating}>
        {creating ? 'Creating…' : '+ Create new calendar'}
      </button>
    </div>
  )
}
