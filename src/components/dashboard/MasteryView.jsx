import { getBadgeMeta } from './badges.js'
import { formatMode } from './progress.js'

function performanceMessage(accuracy) {
  if (accuracy >= 90) {
    return {
      title: 'Outstanding recall',
      body: 'You are answering with precision and speed. Push the round length or try a tougher mode next.'
    }
  }
  if (accuracy >= 70) {
    return {
      title: 'Solid round',
      body: 'Strong foundation. Review the weaker subtopics below to convert those misses into easy XP.'
    }
  }
  if (accuracy >= 50) {
    return {
      title: 'Halfway there',
      body: 'You are getting the core ideas. Revisit the weakest subtopic and run the same topic again.'
    }
  }
  return {
    title: 'Keep practising',
    body: 'Every miss comes with an explanation. Read the breakdown, then replay the topic to lock it in.'
  }
}

function SaveStatus({ saveState }) {
  if (!saveState || saveState === 'saving') {
    return <span className="ss-pill">Saving result…</span>
  }
  if (saveState === 'saved') {
    return <span className="ss-pill ss-pill-success">Saved to leaderboard</span>
  }
  if (saveState === 'offline') {
    return <span className="ss-pill ss-pill-warn">Saved offline</span>
  }
  if (saveState === 'skipped') {
    return <span className="ss-pill">Guest round — not saved</span>
  }
  return <span className="ss-pill ss-pill-danger">Could not save result</span>
}

function MasteryView({
  topic,
  mode,
  report,
  saveState,
  totalXP,
  newlyEarned,
  onPlayAgain,
  onDashboard,
  onViewBadges
}) {
  const feedback = performanceMessage(report.accuracy)
  const earnedBadges = (report.badges || []).map((badge) => ({
    ...badge,
    meta: getBadgeMeta(badge.id)
  }))

  return (
    <section className="ss-page">
      <div className="ss-page-head">
        <div>
          <button type="button" className="ss-back-btn" onClick={onDashboard}>
            ← Back to dashboard
          </button>
          <p className="ss-kicker">Round complete</p>
          <h1>Mastery breakdown</h1>
          <p className="ss-page-intro">
            {topic} · {formatMode(mode)}
          </p>
        </div>
        <SaveStatus saveState={saveState} />
      </div>

      <div className="ss-result-hero">
        <div
          className="ss-accuracy-ring"
          style={{
            background: `conic-gradient(var(--brand) ${report.accuracy * 3.6}deg, var(--line) 0deg)`
          }}
          role="img"
          aria-label={`${report.accuracy} percent accuracy`}
        >
          <div className="ss-accuracy-inner">
            <strong>{report.accuracy}%</strong>
            <span>accuracy</span>
          </div>
        </div>

        <div className="ss-result-copy">
          <span className="ss-eyebrow">{feedback.title}</span>
          <h2>
            {report.totalXP.toLocaleString()} XP earned
          </h2>
          <p>{feedback.body}</p>

          <div className="ss-result-stats">
            <div>
              <small>Correct answers</small>
              <strong>
                {report.correctCount} / {report.totalQuestions}
              </strong>
            </div>
            <div>
              <small>Best streak</small>
              <strong>{report.maxStreak}</strong>
            </div>
            <div>
              <small>Total XP</small>
              <strong>{Number(totalXP || 0).toLocaleString()}</strong>
            </div>
          </div>
        </div>
      </div>

      <div className="ss-results-grid">
        <article className="ss-card">
          <div className="ss-section-head ss-section-head-tight">
            <div>
              <p className="ss-kicker">Subtopic accuracy</p>
              <h2>Where you stand</h2>
            </div>
            <span className="ss-pill">{report.totalQuestions} questions</span>
          </div>

          {report.subtopicBreakdown.length === 0 ? (
            <p className="ss-muted">No answered questions in this round.</p>
          ) : (
            <ul className="ss-breakdown-list">
              {report.subtopicBreakdown.map((item) => (
                <li key={item.subtopic}>
                  <div className="ss-breakdown-head">
                    <span>{item.subtopic}</span>
                    <strong>
                      {item.correct}/{item.total} · {item.accuracy}%
                    </strong>
                  </div>
                  <div className="ss-bar" role="progressbar" aria-label={`${item.subtopic} accuracy`} aria-valuenow={item.accuracy} aria-valuemin={0} aria-valuemax={100}>
                    <span
                      className={`ss-bar-fill${
                        item.accuracy < 50 ? ' is-low' : item.accuracy < 80 ? ' is-mid' : ''
                      }`}
                      style={{ width: `${item.accuracy}%` }}
                    />
                  </div>
                </li>
              ))}
            </ul>
          )}

          {report.weakestSubtopic && (
            <div className="ss-focus-note">
              <span aria-hidden="true">🎯</span>
              <div>
                <strong>Focus next: {report.weakestSubtopic.subtopic}</strong>
                <p>
                  {report.weakestSubtopic.correct} of {report.weakestSubtopic.total}{' '}
                  correct this round. Replay this topic to reinforce it.
                </p>
              </div>
            </div>
          )}
        </article>

        <article className="ss-card">
          <div className="ss-section-head ss-section-head-tight">
            <div>
              <p className="ss-kicker">Achievements</p>
              <h2>Badges this round</h2>
            </div>
            <button type="button" className="ss-link-btn" onClick={onViewBadges}>
              View all →
            </button>
          </div>

          {earnedBadges.length === 0 ? (
            <div className="ss-inline-empty">
              <span aria-hidden="true">🔒</span>
              <p>
                No badges unlocked this time. A 3-answer streak or 100% accuracy
                will get you on the board.
              </p>
            </div>
          ) : (
            <ul className="ss-round-badges">
              {earnedBadges.map((badge) => {
                const isNew = newlyEarned.includes(badge.id)

                return (
                  <li key={badge.id} className="ss-round-badge">
                    <span
                      className={`ss-badge-icon tone-${badge.meta?.tone || 'default'}`}
                      aria-hidden="true"
                    >
                      {badge.meta?.icon || '🏅'}
                    </span>
                    <div>
                      <strong>{badge.meta?.label || badge.label}</strong>
                      <p>{badge.meta?.description || 'Badge earned this round.'}</p>
                    </div>
                    {isNew && <span className="ss-pill ss-pill-new">New</span>}
                  </li>
                )
              })}
            </ul>
          )}
        </article>
      </div>

      <div className="ss-result-actions">
        <button type="button" className="ss-btn ss-btn-primary" onClick={onPlayAgain}>
          Play Again
          <span aria-hidden="true">↻</span>
        </button>
        <button type="button" className="ss-btn ss-btn-secondary" onClick={onDashboard}>
          Return to Dashboard
        </button>
      </div>
    </section>
  )
}

export default MasteryView
