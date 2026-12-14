import { useEffect, useState } from 'react'
import GameArena from './components/arena/GameArena.jsx'
import LeaderboardView from './components/dashboard/LeaderboardView.jsx'
import './components/dashboard/dashboard.css'
import { createPlayer, getSavedPlayer, updatePlayerName } from './services/playerService.js'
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
  const [playerLoaded, setPlayerLoaded] = useState(false)
  const [isNameModalOpen, setIsNameModalOpen] = useState(false)
  const [isEditingName, setIsEditingName] = useState(false)
  const [hasDismissedPrompt, setHasDismissedPrompt] = useState(false)
  const [nameInput, setNameInput] = useState('')
  const [nameError, setNameError] = useState('')
  const [savingName, setSavingName] = useState(false)

  useEffect(() => {
    document.documentElement.style.colorScheme = theme
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, theme)
    } catch (error) {
      console.warn('Theme preference could not be saved:', error)
    }
  }, [theme])

  useEffect(() => {
    let active = true

    async function initBackend() {
      try {
        const res = await getSavedPlayer()
        if (!active) return

        if (res?.success && res?.player) {
          setPlayer(res.player)
        }
        setPlayerLoaded(true)

        await syncPendingSessions()
      } catch (err) {
        console.warn('Backend init skipped:', err)
        if (active) setPlayerLoaded(true)
      }
    }

    function handleOnline() {
      syncPendingSessions().catch((err) => {
        console.warn('Pending session sync failed:', err)
      })
    }

    initBackend()
    window.addEventListener('online', handleOnline)

    return () => {
      active = false
      window.removeEventListener('online', handleOnline)
    }
  }, [])

  function toggleTheme() {
    setTheme((currentTheme) => (currentTheme === 'dark' ? 'light' : 'dark'))
  }

  function openEditNameModal() {
    setNameInput(
      player?.display_name && player.display_name !== 'Guest Sprinter'
        ? player.display_name
        : ''
    )
    setNameError('')
    setIsEditingName(true)
    setIsNameModalOpen(true)
  }

  async function handleSavePlayerName(event) {
    event.preventDefault()
    const trimmed = nameInput.trim()

    if (!trimmed) {
      setNameError('Please enter your name.')
      return
    }

    setSavingName(true)
    setNameError('')

    const result = player?.id
      ? await updatePlayerName(player.id, trimmed)
      : await createPlayer(trimmed)

    setSavingName(false)

    if (!result?.success || !result?.player) {
      setNameError(result?.error || 'Could not save your name. Please try again.')
      return
    }

    setPlayer(result.player)
    setNameInput('')
    setHasDismissedPrompt(false)
    setIsNameModalOpen(false)
    setIsEditingName(false)
  }

  const shouldPromptForGuestName =
    playerLoaded &&
    !hasDismissedPrompt &&
    (!player || player.display_name === 'Guest Sprinter')
  const showNameModal = isNameModalOpen || shouldPromptForGuestName

  return (
    <div className="app-theme" data-theme={theme}>
      <nav
        style={{
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          flexWrap: 'wrap',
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
        <button
          type="button"
          className="nav-player-pill"
          onClick={openEditNameModal}
          aria-label={`Player: ${player?.display_name || 'Guest'}. Edit display name`}
        >
          <span>
            Player: <strong>{player?.display_name || 'Guest'}</strong>
          </span>
          <span className="nav-player-edit">(Edit)</span>
        </button>
      </nav>

      {showNameModal && (
        <div className="player-setup-backdrop" role="presentation">
          <section
            className="player-setup-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="player-setup-title"
          >
            <p className="eyebrow">LEADERBOARD PROFILE</p>
            <h2 id="player-setup-title">Enter your name to join the Leaderboard</h2>
            <p className="player-setup-copy">
              Your display name appears alongside your XP and accuracy on the live rankings.
            </p>
            <form className="player-setup-form" onSubmit={handleSavePlayerName}>
              <input
                type="text"
                value={nameInput}
                onChange={(event) => setNameInput(event.target.value)}
                placeholder="Enter your name"
                aria-label="Your display name"
                maxLength={40}
                disabled={savingName}
                autoFocus
              />
              {nameError && (
                <p className="player-edit-error" role="alert">{nameError}</p>
              )}
              <div className="player-setup-actions">
                <button
                  type="submit"
                  className="primary-button"
                  disabled={savingName || !nameInput.trim()}
                >
                  {savingName ? 'Saving...' : 'Save & Start'}
                </button>
                <button
                  type="button"
                  className="secondary-button"
                  onClick={() => {
                    if (!isEditingName) setHasDismissedPrompt(true)
                    setIsNameModalOpen(false)
                  }}
                  disabled={savingName}
                >
                  {isEditingName ? 'Cancel' : 'Skip for now'}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}

      {activeView === 'arena' ? (
        <GameArena
          theme={theme}
          onToggleTheme={toggleTheme}
          player={player}
          onPlayerChange={setPlayer}
        />
      ) : (
        <main style={{ maxWidth: '1040px', margin: '0 auto', padding: '24px 16px' }}>
          <LeaderboardView
            player={player}
            onBack={() => setActiveView('arena')}
            onStartPlaying={() => setActiveView('arena')}
            onEditName={openEditNameModal}
          />
        </main>
      )}
    </div>
  )
}

export default App