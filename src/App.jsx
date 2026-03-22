import { useState } from 'react'
import GitHubStats from './components/GitHubStats.jsx'
import WeeklyFocus from './components/WeeklyFocus.jsx'
import DailyLog from './components/DailyLog.jsx'

export default function App() {
  const [toast, setToast] = useState(null)

  function showError(msg) {
    setToast(msg)
    setTimeout(() => setToast(null), 5000)
  }

  return (
    <div className="app">
      {toast && <div className="toast">{toast}</div>}
      <header>
        <h1>Dashboard</h1>
      </header>
      <main>
        <GitHubStats />
        <div className="panel">
          <WeeklyFocus onError={showError} />
          <DailyLog onError={showError} />
        </div>
      </main>
    </div>
  )
}
