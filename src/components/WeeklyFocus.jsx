import { useState, useEffect } from 'react'
import { supabase } from '../supabaseClient.js'

function getCurrentMonday() {
  const now = new Date()
  const day = now.getDay()
  const diff = (day + 6) % 7
  const monday = new Date(now)
  monday.setDate(now.getDate() - diff)
  return monday.toISOString().split('T')[0]
}

export default function WeeklyFocus({ onError }) {
  const [focus, setFocus] = useState(null)
  const [input, setInput] = useState('')
  const [editing, setEditing] = useState(false)
  const [loading, setLoading] = useState(true)

  const weekStart = getCurrentMonday()

  useEffect(() => {
    fetchFocus()
  }, [])

  async function fetchFocus() {
    try {
      const { data, error } = await supabase
        .from('weekly_focus')
        .select('*')
        .eq('week_start', weekStart)
        .maybeSingle()
      if (error) throw error
      if (data) {
        setFocus(data)
        setInput(data.focus_text)
      }
    } catch (err) {
      onError(err.message)
    } finally {
      setLoading(false)
    }
  }

  async function saveFocus() {
    if (!input.trim()) return
    try {
      const { error } = await supabase
        .from('weekly_focus')
        .upsert({ focus_text: input.trim(), week_start: weekStart }, { onConflict: 'week_start' })
      if (error) throw error
      setFocus({ focus_text: input.trim(), week_start: weekStart })
      setEditing(false)
    } catch (err) {
      onError(err.message)
    }
  }

  if (loading) return <div className="loading">Loading focus...</div>

  if (!focus || editing) {
    return (
      <div className="focus-section">
        <h3>Weekly Focus</h3>
        <div className="input-row">
          <input
            type="text"
            value={input}
            onChange={e => setInput(e.target.value)}
            placeholder="What's your focus this week?"
            onKeyDown={e => e.key === 'Enter' && saveFocus()}
          />
          <button onClick={saveFocus}>Save</button>
          {editing && <button className="btn-secondary" onClick={() => setEditing(false)}>Cancel</button>}
        </div>
      </div>
    )
  }

  return (
    <div className="focus-section">
      <h3>Weekly Focus</h3>
      <p className="focus-text">{focus.focus_text}</p>
      <button className="btn-small" onClick={() => setEditing(true)}>edit</button>
    </div>
  )
}
