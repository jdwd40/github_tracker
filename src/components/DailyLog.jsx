import { useState, useEffect } from 'react'
import { supabase } from '../supabaseClient.js'

function todayStr() {
  return new Date().toISOString().split('T')[0]
}

function formatDate(dateStr) {
  const d = new Date(dateStr + 'T00:00:00')
  return d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })
}

export default function DailyLog({ onError }) {
  const [input, setInput] = useState('')
  const [logs, setLogs] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchLogs()
  }, [])

  async function fetchLogs() {
    try {
      const { data, error } = await supabase
        .from('daily_log')
        .select('*')
        .order('log_date', { ascending: false })
        .limit(7)
      if (error) throw error
      setLogs(data || [])
      const todayLog = data?.find(l => l.log_date === todayStr())
      if (todayLog) setInput(todayLog.log_text)
    } catch (err) {
      onError(err.message)
    } finally {
      setLoading(false)
    }
  }

  async function saveLog() {
    if (!input.trim()) return
    try {
      const { error } = await supabase
        .from('daily_log')
        .upsert({ log_text: input.trim(), log_date: todayStr() }, { onConflict: 'log_date' })
      if (error) throw error
      await fetchLogs()
    } catch (err) {
      onError(err.message)
    }
  }

  if (loading) return <div className="loading">Loading log...</div>

  return (
    <div className="log-section">
      <h3>Daily Log</h3>
      <div className="input-row">
        <input
          type="text"
          value={input}
          onChange={e => setInput(e.target.value)}
          placeholder="What did you do today?"
          onKeyDown={e => e.key === 'Enter' && saveLog()}
        />
        <button onClick={saveLog}>Save</button>
      </div>
      <div className="log-list">
        {logs.map(log => (
          <div key={log.id} className="log-entry">
            <span className="log-date">{formatDate(log.log_date)}</span>
            <span className="log-text">{log.log_text}</span>
          </div>
        ))}
      </div>
    </div>
  )
}
