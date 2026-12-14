import { useEffect, useMemo, useState } from 'react'
import questions from './data/questions.json'
import { createGameSession, generateMasteryReport } from './engine/gameEngine.js'
import { createPlayer, getSavedPlayer } from './services/playerService.js'

import {
  saveGameSession,
  getPlayerSessions,
  syncPendingSessions
} from './services/sessionService.js'

import AppHeader from './components/dashboard/AppHeader.jsx'
import HomeView from './components/dashboard/HomeView.jsx'
import TopicSelectView from './components/dashboard/TopicSelectView.jsx'
import BadgesView from './components/dashboard/BadgesView.jsx'
import LeaderboardView from './components/dashboard/LeaderboardView.jsx'
import MasteryView from './components/dashboard/MasteryView.jsx'
import RoundScreen from './components/dashboard/RoundScreen.jsx'
import {
  buildDashboardProgress,
  buildTopics,
  recordRound
} from './components/dashboard/progress.js'
import './components/dashboard/dashboard.css'

const ROUND_LIMIT = 10

function App() {
  const [booting, setBooting] = useState(true)
  const [player, setPlayer] = useState(null)
  const [view, setView] = useState('home')
  const [progress, setProgress] = useState(() => buildDashboardProgress([]))
  const [round, setRound] = useState(null)
  const [result, setResult] = useState(null)
  const [startError, setStartError] = useState('')

  const topics = useMemo(() => buildTopics(questions), [])

  useEffect(() => {
    let isActive = true

    async function loadPlayer() {
      const saved = await getSavedPlayer()

      if (!isActive) return

      if (saved.success && saved.player) {
        setPlayer(saved.player)
      }

      setBooting(false)
    }

    async function handleOnline() {
      const syncResult = await syncPendingSessions()

      if (!syncResult.success) {
        console.warn('Session sync skipped:', syncResult.error)
      }
    }

    loadPlayer()

    if (navigator.onLine) {
      handleOnline()
    }

    window.addEventListener('online', handleOnline)

    return () => {
      isActive = false
      window.removeEventListener('online', handleOnline)
    }
  }, [])

  useEffect(() => {
    let isActive = true

    async function loadProgress() {
      if (!player) {
        setProgress(buildDashboardProgress([]))
        return
      }

      const history = await getPlayerSessions(player.id)

      if (!isActive) return

      setProgress(
        buildDashboardProgress(history.success ? history.sessions || [] : [])
      )
    }

    loadProgress()

    return () => {
      isActive = false
    }
  }, [player])

  async function refreshProgress(playerId) {
    const history = await getPlayerSessions(playerId)
    setProgress(
      buildDashboardProgress(history.success ? history.sessions || [] : [])
    )
  }

  function navigate(nextView) {
    setStartError('')
    setView(nextView)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  async function handleCreatePlayer(displayName) {
    const created = await createPlayer(displayName)

    if (created.success && created.player) {
      setPlayer(created.player)
      refreshProgress(created.player.id)
    }

    return created
  }

  function handleStartGame(topic, mode) {
    if (!player) {
      setStartError('Create a player profile before starting a round.')
      return
    }

    const session = createGameSession(questions, {
      topic,
      mode,
      limit: ROUND_LIMIT
    })

    if (!session.questions.length) {
      setStartError('No challenges are available for that combination yet.')
      return
    }

    setStartError('')
    setRound({ session, topic, mode, startedAt: Date.now() })
    navigate('arena')
  }

  async function handleRoundComplete(finalSession) {
    const activeRound = round
    if (!activeRound) return

    const report = generateMasteryReport(finalSession)
    const { newlyEarned } = recordRound(report)

    setResult({
      report,
      session: finalSession,
      topic: activeRound.topic,
      mode: activeRound.mode,
      newlyEarned,
      saveState: player && report.totalQuestions > 0 ? 'saving' : 'skipped'
    })
    setRound(null)
    navigate('results')

    if (!player || report.totalQuestions === 0) return

    const saveResult = await saveGameSession({
      player_id: player.id,
      subject: activeRound.topic,
      game_mode: activeRound.mode,
      total_questions: report.totalQuestions,
      correct_answers: report.correctCount,
      xp_earned: report.totalXP,
      duration_seconds: Math.max(
        1,
        Math.round((Date.now() - activeRound.startedAt) / 1000)
      )
    })

    setResult((previous) =>
      previous
        ? {
            ...previous,
            saveState: saveResult.success
              ? saveResult.offline
                ? 'offline'
                : 'saved'
              : 'error'
          }
        : previous
    )

    await refreshProgress(player.id)
  }

  function handlePlayAgain() {
    if (!result) return
    handleStartGame(result.topic, result.mode)
  }

  if (booting) {
    return (
      <div className="ss-app">
        <div className="ss-boot">
          <span className="ss-boot-mark" aria-hidden="true">
            ⚡
          </span>
          <h1>SkillSprint</h1>
          <p>Loading your dashboard…</p>
        </div>
      </div>
    )
  }

  return (
    <div className="ss-app">
      <AppHeader player={player} view={view} onNavigate={navigate} />

      <main className="ss-main">
        {view === 'home' && (
          <HomeView
            player={player}
            progress={progress}
            onStartPlaying={() => navigate('select')}
            onOpenLeaderboard={() => navigate('leaderboard')}
            onOpenBadges={() => navigate('badges')}
            onCreatePlayer={handleCreatePlayer}
          />
        )}

        {view === 'select' && (
          <TopicSelectView
            topics={topics}
            hasPlayer={Boolean(player)}
            onStart={handleStartGame}
            onGoHome={() => navigate('home')}
            startError={startError}
          />
        )}

        {view === 'badges' && (
          <BadgesView progress={progress} onBack={() => navigate('home')} />
        )}

        {view === 'leaderboard' && (
          <LeaderboardView
            player={player}
            onBack={() => navigate('home')}
            onStartPlaying={() => navigate('select')}
          />
        )}

        {view === 'arena' && round && (
          <RoundScreen
            key={round.startedAt}
            session={round.session}
            topic={round.topic}
            mode={round.mode}
            onComplete={handleRoundComplete}
            onExit={() => navigate('select')}
          />
        )}

        {view === 'results' && result && (
          <MasteryView
            topic={result.topic}
            mode={result.mode}
            report={result.report}
            saveState={result.saveState}
            totalXP={progress.totalXP}
            newlyEarned={result.newlyEarned}
            onPlayAgain={handlePlayAgain}
            onDashboard={() => navigate('home')}
            onViewBadges={() => navigate('badges')}
          />
        )}
      </main>
    </div>
  )
}

export default App
