import { useEffect, useState } from 'react'
import { getLeaderboard } from '../../services/leaderboardService.js'

function formatXP(value) {
  return (Number(value) || 0).toLocaleString()
}

function LeaderboardView({ player, onBack, onStartPlaying, onEditName }) {
  const [status, setStatus] = useState('loading')
  const [rows, setRows] = useState([])
  const [error, setError] = useState('')
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    let isActive = true

    async function load() {
      setStatus('loading')
      setError('')

      const result = await getLeaderboard()

      if (!isActive) return

      if (result.success) {
        const sorted = [...(result.leaderboard || [])].sort(
          (a, b) => (Number(a.rank) || 0) - (Number(b.rank) || 0)
        )
        setRows(sorted)
        setStatus('ready')
      } else {
        setRows([])
        setError(result.error || 'The leaderboard could not be loaded.')
        setStatus('error')
      }
    }

    load()

    return () => {
      isActive = false
    }
  }, [reloadKey, player?.display_name])

  const currentPlayerRow = player
    ? rows.find((row) => row.player_id === player.id)
    : null
  const podium = rows.slice(0, 3)
  const remainder = rows.slice(3)

  return (
    <section className="ss-page">
      <div className="ss-page-head">
        <div>
          <button type="button" className="ss-back-btn" onClick={onBack}>
            ← Back to dashboard
          </button>
          <p className="ss-kicker">Rankings</p>
          <h1>Leaderboard</h1>
          <p className="ss-page-intro">
            Live rankings across every saved round. Keep your streak alive to
            climb.
          </p>
        </div>
        <div className="ss-badge-summary">
          <strong>{rows.length}</strong>
          <span>ranked players</span>
        </div>
      </div>

      {player && (
        <div className="ss-your-rank">
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
              <p className="ss-kicker" style={{ margin: 0 }}>Your position</p>
              {onEditName && (
                <button
                  type="button"
                  className="ss-btn ss-btn-secondary ss-btn-small"
                  style={{ padding: '2px 10px', fontSize: '0.72rem', minHeight: 'auto' }}
                  onClick={onEditName}
                >
                  Edit name
                </button>
              )}
            </div>
            <strong>
              {currentPlayerRow
                ? `#${currentPlayerRow.rank} · ${formatXP(currentPlayerRow.total_xp)} XP`
                : player.display_name}
            </strong>
          </div>
          <p>
            {currentPlayerRow
              ? `${currentPlayerRow.games_played} rounds · ${Math.round(
                  Number(currentPlayerRow.average_accuracy) || 0
                )}% average accuracy`
              : 'Play and save a round to enter the rankings.'}
          </p>
          <button type="button" className="ss-btn ss-btn-secondary ss-btn-small" onClick={onStartPlaying}>
            Play a round
          </button>
        </div>
      )}

      {status === 'loading' && (
        <div className="ss-leaderboard-skeleton" aria-label="Loading leaderboard">
          {[0, 1, 2, 3].map((item) => (
            <div key={item} className="ss-skeleton-row" />
          ))}
        </div>
      )}

      {status === 'error' && (
        <div className="ss-empty">
          <span className="ss-empty-icon" aria-hidden="true">
            📡
          </span>
          <h2>Leaderboard unavailable</h2>
          <p>{error}</p>
          <p className="ss-muted">
            Rankings are served by Supabase and need an internet connection.
            Offline rounds are kept locally and sync when you reconnect.
          </p>
          <button
            type="button"
            className="ss-btn ss-btn-secondary"
            onClick={() => setReloadKey((key) => key + 1)}
          >
            Try again
          </button>
        </div>
      )}

      {status === 'ready' && rows.length === 0 && (
        <div className="ss-empty">
          <span className="ss-empty-icon" aria-hidden="true">
            🏆
          </span>
          <h2>The board is empty</h2>
          <p>No saved rounds yet. Be the first player on the leaderboard.</p>
          <button type="button" className="ss-btn ss-btn-primary" onClick={onStartPlaying}>
            Start Playing
          </button>
        </div>
      )}

      {status === 'ready' && rows.length > 0 && (
        <>
          <div className="ss-podium">
            {podium.map((row, index) => {
              const rank = Number(row.rank) || index + 1
              const isCurrent = row.player_id === player?.id

              return (
                <article
                  key={row.player_id || `${row.display_name}-${index}`}
                  className={`ss-podium-card rank-${rank}${isCurrent ? ' is-current' : ''}`}
                >
                  <span className="ss-podium-medal" aria-hidden="true">
                    {rank === 1 ? '🥇' : rank === 2 ? '🥈' : '🥉'}
                  </span>
                  <span className="ss-podium-rank">#{rank}</span>
                  <h2>{row.display_name}</h2>
                  <strong>{formatXP(row.total_xp)} XP</strong>
                  <small>
                    {row.games_played} rounds ·{' '}
                    {Math.round(Number(row.average_accuracy) || 0)}% accuracy
                  </small>
                  {isCurrent && <span className="ss-pill ss-pill-brand">You</span>}
                </article>
              )
            })}
          </div>

          <div className="ss-card ss-leaderboard-table">
            <div className="ss-lb-head" aria-hidden="true">
              <span>Rank</span>
              <span>Player</span>
              <span>XP</span>
              <span>Rounds</span>
              <span>Accuracy</span>
            </div>

            {remainder.map((row, index) => {
              const rank = Number(row.rank) || index + 4
              const isCurrent = row.player_id === player?.id

              return (
                <div
                  key={row.player_id || `${row.display_name}-${rank}`}
                  className={`ss-lb-row${isCurrent ? ' is-current' : ''}`}
                >
                  <span className="ss-lb-rank">{rank}</span>
                  <span className="ss-lb-player">
                    <span className="ss-avatar ss-avatar-small" aria-hidden="true">
                      {row.display_name?.trim().charAt(0).toUpperCase() || '?'}
                    </span>
                    {row.display_name}
                    {isCurrent && <span className="ss-pill ss-pill-brand">You</span>}
                  </span>
                  <span className="ss-lb-xp">{formatXP(row.total_xp)}</span>
                  <span>{row.games_played}</span>
                  <span>{Math.round(Number(row.average_accuracy) || 0)}%</span>
                </div>
              )
            })}
          </div>
        </>
      )}
    </section>
  )
}

export default LeaderboardView
