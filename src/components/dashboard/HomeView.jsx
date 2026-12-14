import { useState } from 'react'
import { BADGE_CATALOG } from './badges.js'

function ProgressBar({ value, label, tone = 'brand' }) {
  const safeValue = Math.max(0, Math.min(100, Number(value) || 0))

  return (
    <div
      className={`ss-bar ss-bar-${tone}`}
      role="progressbar"
      aria-label={label}
      aria-valuenow={safeValue}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <span className="ss-bar-fill" style={{ width: `${safeValue}%` }} />
    </div>
  )
}

function HomeView({
  player,
  progress,
  onStartPlaying,
  onOpenLeaderboard,
  onOpenBadges,
  onCreatePlayer
}) {
  const [isNamingOpen, setIsNamingOpen] = useState(false)
  const [name, setName] = useState('')
  const [creating, setCreating] = useState(false)
  const [createError, setCreateError] = useState('')
  const [startAfterCreate, setStartAfterCreate] = useState(false)

  const earnedIds = progress.earnedBadges.map((badge) => badge.id)
  const milestoneProgress = Math.min(
    100,
    Math.round((progress.currentStreak / (progress.milestone.target || 3)) * 100)
  )

  function openNaming(shouldStart) {
    setStartAfterCreate(shouldStart)
    setCreateError('')
    setIsNamingOpen(true)
  }

  function handleStart() {
    if (player) {
      onStartPlaying()
      return
    }
    openNaming(true)
  }

  async function handleCreate(event) {
    event.preventDefault()
    const trimmed = name.trim()

    if (!trimmed) {
      setCreateError('Enter a display name to continue.')
      return
    }

    setCreating(true)
    setCreateError('')

    const result = await onCreatePlayer(trimmed)

    setCreating(false)

    if (!result.success) {
      setCreateError(result.error || 'Could not create your player. Try again.')
      return
    }

    setIsNamingOpen(false)
    setName('')

    if (startAfterCreate) onStartPlaying()
  }

  return (
    <>
      <section className="ss-hero">
        <div className="ss-hero-copy">
          <span className="ss-eyebrow">Gamified micro-learning</span>
          <h1>
            Turn revision into a <span className="ss-accent-text">sprint.</span>
          </h1>
          <p>
            Short, timed rounds across Python, Data Science, Web Development and
            SQL. Answer fast, build streaks, earn XP and see exactly which
            subtopics need another pass.
          </p>

          <div className="ss-actions">
            <button type="button" className="ss-btn ss-btn-primary" onClick={handleStart}>
              Start Playing
              <span aria-hidden="true">→</span>
            </button>
            <button
              type="button"
              className="ss-btn ss-btn-secondary"
              onClick={onOpenLeaderboard}
            >
              View leaderboard
            </button>
          </div>

          {!player && (
            <div className="ss-guest-banner">
              <div>
                <strong>You are browsing as a guest.</strong>
                <p>Create a player profile so your XP, streaks and badges are saved.</p>
              </div>
              <button
                type="button"
                className="ss-btn ss-btn-ghost ss-btn-small"
                onClick={() => openNaming(false)}
              >
                Create profile
              </button>
            </div>
          )}
        </div>

        <aside className="ss-card ss-level-panel" aria-label="Level progress">
          <div className="ss-level-head">
            <div className="ss-level-badge">
              <small>Level</small>
              <strong>{progress.level}</strong>
            </div>
            <div>
              <p className="ss-kicker">Total experience</p>
              <p className="ss-level-xp">{progress.totalXP.toLocaleString()} XP</p>
            </div>
          </div>

          <ProgressBar
            value={progress.progressPercent}
            label={`Progress to level ${progress.level + 1}`}
          />

          <div className="ss-level-foot">
            <span>
              {progress.xpIntoLevel.toLocaleString()} /{' '}
              {progress.levelSize.toLocaleString()} XP
            </span>
            <span>{progress.xpToNextLevel.toLocaleString()} XP to next level</span>
          </div>

          <div className="ss-mini-stats">
            <div>
              <span className="ss-mini-icon" aria-hidden="true">
                🔥
              </span>
              <div>
                <strong>{progress.currentStreak}</strong>
                <small>current streak</small>
              </div>
            </div>
            <div>
              <span className="ss-mini-icon" aria-hidden="true">
                🎯
              </span>
              <div>
                <strong>{progress.accuracy}%</strong>
                <small>accuracy</small>
              </div>
            </div>
          </div>
        </aside>
      </section>

      <section className="ss-section" aria-labelledby="overview-title">
        <div className="ss-section-head">
          <div>
            <p className="ss-kicker">Progress overview</p>
            <h2 id="overview-title">Your training so far</h2>
          </div>
          <button type="button" className="ss-link-btn" onClick={onOpenLeaderboard}>
            See where you rank →
          </button>
        </div>

        <div className="ss-stats-grid">
          <article className="ss-card ss-stat">
            <span className="ss-stat-icon" aria-hidden="true">
              ✦
            </span>
            <p>Total XP</p>
            <strong>{progress.totalXP.toLocaleString()}</strong>
            <small>Earned across all rounds</small>
          </article>
          <article className="ss-card ss-stat">
            <span className="ss-stat-icon" aria-hidden="true">
              ◎
            </span>
            <p>Level</p>
            <strong>{progress.level}</strong>
            <small>{progress.xpToNextLevel.toLocaleString()} XP to level {progress.level + 1}</small>
          </article>
          <article className="ss-card ss-stat">
            <span className="ss-stat-icon" aria-hidden="true">
              ▣
            </span>
            <p>Rounds played</p>
            <strong>{progress.gamesPlayed}</strong>
            <small>{progress.correctAnswers} of {progress.totalQuestions} answers correct</small>
          </article>
          <article className="ss-card ss-stat">
            <span className="ss-stat-icon" aria-hidden="true">
              ★
            </span>
            <p>Best streak</p>
            <strong>{progress.bestStreak}</strong>
            <small>Consecutive correct answers</small>
          </article>
        </div>
      </section>

      <section className="ss-two-col" aria-label="Level and streak details">
        <article className="ss-card ss-progress-card">
          <div className="ss-section-head ss-section-head-tight">
            <div>
              <p className="ss-kicker">Level progress</p>
              <h3>Level {progress.level}</h3>
            </div>
            <span className="ss-pill">{progress.progressPercent}%</span>
          </div>

          <ProgressBar
            value={progress.progressPercent}
            label={`Progress to level ${progress.level + 1}`}
          />

          <p className="ss-muted">
            {progress.xpIntoLevel.toLocaleString()} XP into this level.{' '}
            {progress.xpToNextLevel.toLocaleString()} XP to unlock level{' '}
            {progress.level + 1}.
          </p>
        </article>

        <article className="ss-card ss-progress-card">
          <div className="ss-section-head ss-section-head-tight">
            <div>
              <p className="ss-kicker">Current streak</p>
              <h3>{progress.currentStreak} in a row</h3>
            </div>
            <span className="ss-flame" aria-hidden="true">
              🔥
            </span>
          </div>

          <ProgressBar
            value={milestoneProgress}
            label={`Streak progress toward the ${progress.milestone.target} answer milestone`}
            tone="amber"
          />

          <p className="ss-muted">
            {progress.milestone.remaining === 0
              ? `Maximum ${progress.milestone.multiplier} multiplier reached. Keep it alive.`
              : `${progress.milestone.remaining} more correct answer${
                  progress.milestone.remaining === 1 ? '' : 's'
                } for a ${progress.milestone.multiplier} XP multiplier.`}
          </p>
        </article>
      </section>

      <section className="ss-section" aria-labelledby="badges-preview-title">
        <div className="ss-section-head">
          <div>
            <p className="ss-kicker">Achievements</p>
            <h2 id="badges-preview-title">Badges</h2>
          </div>
          <button type="button" className="ss-link-btn" onClick={onOpenBadges}>
            View all badges →
          </button>
        </div>

        <div className="ss-badges-grid">
          {BADGE_CATALOG.map((badge) => {
            const earned = earnedIds.includes(badge.id)

            return (
              <article
                key={badge.id}
                className={`ss-badge-card${earned ? ' is-earned' : ' is-locked'}`}
              >
                <span className={`ss-badge-icon tone-${badge.tone}`} aria-hidden="true">
                  {earned ? badge.icon : '🔒'}
                </span>
                <div>
                  <h3>{badge.label}</h3>
                  <p>{badge.description}</p>
                </div>
                <span className={`ss-pill${earned ? ' ss-pill-success' : ''}`}>
                  {earned ? 'Earned' : 'Locked'}
                </span>
              </article>
            )
          })}
        </div>
      </section>

      <section className="ss-cta-band">
        <div>
          <h2>Ready for your next sprint?</h2>
          <p>Pick a topic, choose a game mode and put your recall to the test.</p>
        </div>
        <button type="button" className="ss-btn ss-btn-primary" onClick={handleStart}>
          Start Playing
          <span aria-hidden="true">→</span>
        </button>
      </section>

      {isNamingOpen && (
        <div className="ss-modal-backdrop" role="presentation">
          <div
            className="ss-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="player-dialog-title"
          >
            <button
              type="button"
              className="ss-modal-close"
              onClick={() => setIsNamingOpen(false)}
              aria-label="Close player setup"
            >
              ×
            </button>

            <p className="ss-kicker">Player setup</p>
            <h2 id="player-dialog-title">What should we call you?</h2>
            <p className="ss-muted">
              Your display name appears on the leaderboard and is stored with your
              game sessions.
            </p>

            <form onSubmit={handleCreate} className="ss-form">
              <label htmlFor="player-name">Display name</label>
              <input
                id="player-name"
                type="text"
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="e.g. Vignesh"
                maxLength={40}
                autoFocus
                disabled={creating}
              />
              {createError && <p className="ss-form-error">{createError}</p>}

              <button
                type="submit"
                className="ss-btn ss-btn-primary ss-btn-block"
                disabled={creating}
              >
                {creating ? 'Creating profile…' : 'Continue'}
              </button>
            </form>
          </div>
        </div>
      )}
    </>
  )
}

export default HomeView
