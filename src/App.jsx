import { useEffect, useState } from 'react'
import { createPlayer, getSavedPlayer } from './services/playerService'

import {
  saveGameSession,
  getPlayerSessions,
  syncPendingSessions
} from './services/sessionService'

import { getLeaderboard } from './services/leaderboardService'

function App() {
  const [player, setPlayer] = useState(null)
  const [message, setMessage] = useState('Checking player...')

  useEffect(() => {
    async function loadPlayer() {
      const result = await getSavedPlayer()

      if (result.success && result.player) {
        setPlayer(result.player)
        setMessage(`Welcome back, ${result.player.display_name}!`)
      } else if (result.success) {
        setMessage('No saved player found. Create one first.')
      } else {
        setMessage(`Error: ${result.error}`)
      }
    }

    loadPlayer()
  }, [])
  useEffect(() => {
  async function handleOnline() {
    console.log('Internet connection restored!')

    const result = await syncPendingSessions()

    if (result.success) {
      console.log(`${result.synced} sessions synchronized!`)
    } else {
      console.error('Sync failed:', result.error)
    }
  }

  // Try syncing when the application starts
  if (navigator.onLine) {
    handleOnline()
  }

  // Automatically sync when internet returns
  window.addEventListener('online', handleOnline)

  return () => {
    window.removeEventListener('online', handleOnline)
  }
}, [])

  async function handleCreatePlayer() { 
    const name = prompt('Enter your player name')

    if (!name) return

    const result = await createPlayer(name)

    if (result.success) {
      setPlayer(result.player)
      setMessage(`Welcome, ${result.player.display_name}!`)
    } else {
      setMessage(`Error: ${result.error}`)
    }
  }

  async function handleSaveSession() {
    if (!player) {
      setMessage('Please create a player first!')
      return
    }

    const result = await saveGameSession({
      player_id: player.id,
      subject: 'JavaScript',
      game_mode: 'MCQ',
      total_questions: 10,
      correct_answers: 8,
      xp_earned: 80,
      duration_seconds: 120
    })

    if (result.success) {
      setMessage('Game session saved successfully!')
      console.log('Saved session:', result.session)
console.log('Was saved offline?', result.offline)
console.log(
  'Pending sessions:',
  JSON.parse(localStorage.getItem('skillsprint_pending_sessions') || '[]')
)
    } else {
      setMessage(`Session error: ${result.error}`)
    }
  }
  async function handleGetSessions() {
  if (!player) {
    setMessage('Please create a player first!')
    return
  }

  const result = await getPlayerSessions(player.id)

  if (result.success) {
    console.log('Player Game History:', result.sessions)
    setMessage(`Found ${result.sessions.length} game sessions!`)
  } else {
    setMessage(`History error: ${result.error}`)
  }
}
async function handleGetLeaderboard() {
  const result = await getLeaderboard()

  if (result.success) {
    console.log('Leaderboard:', result.leaderboard)
    setMessage(`Leaderboard loaded! ${result.leaderboard.length} players found.`)
  } else {
    setMessage(`Leaderboard error: ${result.error}`)
  }
}

  return (
    <div style={{ padding: '30px' }}>
      <h1>SkillSprint - Backend Testing</h1>

      <p>{message}</p>

      {player ? (
        <>
          <h3>Player: {player.display_name}</h3>
          <p>Player ID: {player.id}</p>

          <button onClick={handleSaveSession}>
            Save Test Game Session
          </button>
          <button onClick={handleGetSessions}>
  Get My Game History
</button>
<button onClick={handleGetLeaderboard}>
  Get Leaderboard
</button>
<button
  onClick={async () => {
    const result = await syncPendingSessions()
    console.log('Manual sync result:', result)
    console.log(
      'Remaining pending sessions:',
      JSON.parse(localStorage.getItem('skillsprint_pending_sessions') || '[]')
    )
  }}
>
  Test Session Sync
</button>
        </>
      ) : (
        <button onClick={handleCreatePlayer}>
          Create Player
        </button>
      )}
    </div>
  )
}

export default App