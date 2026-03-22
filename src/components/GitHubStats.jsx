import { useState, useEffect } from 'react'

function getDateStr(date) {
  return date.toISOString().split('T')[0]
}

function calcStats(events) {
  const pushEvents = events.filter(e => e.type === 'PushEvent')

  // group commits by date
  const commitsByDate = {}
  for (const event of pushEvents) {
    const date = getDateStr(new Date(event.created_at))
    const count = event.payload?.commits?.length || 0
    commitsByDate[date] = (commitsByDate[date] || 0) + count
  }

  const today = getDateStr(new Date())

  // streak: walk back from today counting consecutive days with commits
  let streak = 0
  const d = new Date()
  // if no commits today, start checking from yesterday
  if (!commitsByDate[getDateStr(d)]) {
    d.setDate(d.getDate() - 1)
  }
  while (commitsByDate[getDateStr(d)]) {
    streak++
    d.setDate(d.getDate() - 1)
  }

  // commits today
  const commitsToday = commitsByDate[today] || 0

  // commits this week (Mon-Sun)
  const now = new Date()
  const dayOfWeek = now.getDay()
  const monday = new Date(now)
  monday.setDate(now.getDate() - ((dayOfWeek + 6) % 7))
  monday.setHours(0, 0, 0, 0)
  let commitsThisWeek = 0
  for (const [dateStr, count] of Object.entries(commitsByDate)) {
    if (new Date(dateStr) >= monday) commitsThisWeek += count
  }

  // last 7 days activity
  const last7 = []
  for (let i = 6; i >= 0; i--) {
    const dd = new Date()
    dd.setDate(dd.getDate() - i)
    const ds = getDateStr(dd)
    last7.push({
      date: ds,
      label: dd.toLocaleDateString('en-GB', { weekday: 'short' }),
      count: commitsByDate[ds] || 0
    })
  }

  // 3 most recently active repos
  const repoMap = {}
  for (const event of pushEvents) {
    const name = event.repo?.name?.split('/')[1] || event.repo?.name
    if (!repoMap[name] || new Date(event.created_at) > new Date(repoMap[name])) {
      repoMap[name] = event.created_at
    }
  }
  const recentRepos = Object.entries(repoMap)
    .sort((a, b) => new Date(b[1]) - new Date(a[1]))
    .slice(0, 3)
    .map(([name, date]) => ({
      name,
      lastPush: new Date(date).toLocaleDateString('en-GB', {
        day: 'numeric', month: 'short'
      })
    }))

  return { streak, commitsToday, commitsThisWeek, last7, recentRepos }
}

export default function GitHubStats() {
  const [stats, setStats] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    fetch('https://api.github.com/users/jdwd40/events?per_page=100')
      .then(res => {
        if (!res.ok) {
          if (res.status === 403) throw new Error('GitHub API rate limit exceeded. Try again later.')
          throw new Error(`GitHub API error: ${res.status}`)
        }
        return res.json()
      })
      .then(events => {
        setStats(calcStats(events))
        setLoading(false)
      })
      .catch(err => {
        setError(err.message)
        setLoading(false)
      })
  }, [])

  if (loading) return <div className="panel"><div className="loading">Loading GitHub data...</div></div>
  if (error) return <div className="panel"><div className="error-msg">{error}</div></div>

  const maxCommits = Math.max(...stats.last7.map(d => d.count), 1)

  return (
    <div className="panel">
      <h2>GitHub</h2>

      <div className="stat-grid">
        <div className="stat">
          <span className="stat-value">{stats.streak}</span>
          <span className="stat-label">day streak</span>
        </div>
        <div className="stat">
          <span className="stat-value">{stats.commitsToday}</span>
          <span className="stat-label">today</span>
        </div>
        <div className="stat">
          <span className="stat-value">{stats.commitsThisWeek}</span>
          <span className="stat-label">this week</span>
        </div>
      </div>

      <div className="activity-chart">
        {stats.last7.map(day => (
          <div key={day.date} className="bar-col">
            <div
              className="bar"
              style={{ height: `${(day.count / maxCommits) * 100}%` }}
              title={`${day.count} commits`}
            />
            <span className="bar-label">{day.label}</span>
          </div>
        ))}
      </div>

      <div className="recent-repos">
        <h3>Recent Repos</h3>
        {stats.recentRepos.map(r => (
          <div key={r.name} className="repo-row">
            <span className="repo-name">{r.name}</span>
            <span className="repo-date">{r.lastPush}</span>
          </div>
        ))}
      </div>
    </div>
  )
}
