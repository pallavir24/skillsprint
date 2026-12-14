import { useEffect, useState } from 'react'
import GameArena from './components/arena/GameArena.jsx'
import LeaderboardView from './components/dashboard/LeaderboardView.jsx'
import './components/dashboard/dashboard.css'
import { getSavedPlayer } from './services/playerService.js'
import { syncPendingSessions } from './services/sessionService.js'
import './App.css'

const THEME_STORAGE_KEY = 'skillsprint_theme'

function getInitialTheme() {
  try {
    const savedTheme = window.localStorage.getItem(THEME_STORAGE_KEY)
    if (savedTheme === 'light' || savedTheme === 'dark') return savedTheme
  } catch (error) {
    console.warn('Theme preference could not be loaded:', error)
  }

  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

function App() {
  const [theme, setTheme] = useState(getInitialTheme)
  const [activeView, setActiveView] = useState('arena') // 'arena' | 'leaderboard'
  const [player, setPlayer] = useState(null)

  useEffect(() => {
    document.documentElement.style.colorScheme = theme
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, theme)
    } catch (error) {
      console.warn('Theme preference could not be saved:', error)
    }
  }, [theme])

  useEffect(() => {
    async function initBackend() {
      try {
        const res = await getSavedPlayer()
        if (res?.success && res?.player) {
          setPlayer(res.player)
        }
        await syncPendingSessions()
      } catch (err) {
        console.warn('Backend init skipped:', err)
      }
    }
    initBackend()
  }, [])

  function toggleTheme() {
    setTheme((currentTheme) => (currentTheme === 'dark' ? 'light' : 'dark'))
  }

  return (
    <div className="app-theme" data-theme={theme}>
      <nav
        style={{
          display: 'flex',
          justifyContent: 'center',
          gap: '12px',
          padding: '12px 16px',
          borderBottom: '1px solid rgba(128, 128, 128, 0.2)',
        }}
      >
        <button
          type="button"
          onClick={() => setActiveView('arena')}
          style={{
            padding: '8px 18px',
            borderRadius: '999px',
            border: '1px solid #1f7a4d',
            background: activeView === 'arena' ? '#1f7a4d' : 'transparent',
            color: activeView === 'arena' ? '#ffffff' : 'inherit',
            fontWeight: 600,
            cursor: 'pointer',
          }}
        >
          Play Arena
        </button>
        <button
          type="button"
          onClick={() => setActiveView('leaderboard')}
          style={{
            padding: '8px 18px',
            borderRadius: '999px',
            border: '1px solid #1f7a4d',
            background: activeView === 'leaderboard' ? '#1f7a4d' : 'transparent',
            color: activeView === 'leaderboard' ? '#ffffff' : 'inherit',
            fontWeight: 600,
            cursor: 'pointer',
          }}
        >
          Leaderboard
        </button>
      </nav>

      {activeView === 'arena' ? (
        <GameArena theme={theme} onToggleTheme={toggleTheme} />
      ) : (
        <main style={{ maxWidth: '1040px', margin: '0 auto', padding: '24px 16px' }}>
          <LeaderboardView
            player={player}
            onBack={() => setActiveView('arena')}
            onStartPlaying={() => setActiveView('arena')}
          />
        </main>
      )}
    </div>
  )
}

export default App