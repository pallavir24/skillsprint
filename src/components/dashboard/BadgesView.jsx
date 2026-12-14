import { BADGE_CATALOG } from './badges.js'

function BadgesView({ progress, onBack }) {
  const earnedCount = progress.earnedBadges.length

  return (
    <section className="ss-page">
      <div className="ss-page-head">
        <div>
          <button type="button" className="ss-back-btn" onClick={onBack}>
            ← Back to dashboard
          </button>
          <p className="ss-kicker">Achievements</p>
          <h1>Badge collection</h1>
          <p className="ss-page-intro">
            Badges are unlocked by the game engine at the end of a round based on
            accuracy, streaks and answering speed.
          </p>
        </div>
        <div className="ss-badge-summary">
          <strong>
            {earnedCount} / {BADGE_CATALOG.length}
          </strong>
          <span>badges earned</span>
        </div>
      </div>

      <div className="ss-badges-grid ss-badges-grid-large">
        {BADGE_CATALOG.map((badge) => {
          const earned = progress.earnedBadges.some((item) => item.id === badge.id)
          const isNew = progress.lastNewBadges.includes(badge.id)

          return (
            <article
              key={badge.id}
              className={`ss-badge-card ss-badge-card-large${
                earned ? ' is-earned' : ' is-locked'
              }`}
            >
              <span className={`ss-badge-icon tone-${badge.tone}`} aria-hidden="true">
                {earned ? badge.icon : '🔒'}
              </span>
              <div className="ss-badge-content">
                <div className="ss-badge-title-row">
                  <h2>{badge.label}</h2>
                  {isNew && <span className="ss-pill ss-pill-new">New</span>}
                </div>
                <p>{badge.description}</p>
                <span className={`ss-pill${earned ? ' ss-pill-success' : ''}`}>
                  {earned ? 'Earned' : 'Locked'}
                </span>
              </div>
            </article>
          )
        })}
      </div>

      {earnedCount === 0 && (
        <div className="ss-empty ss-empty-wide">
          <span className="ss-empty-icon" aria-hidden="true">
            🏁
          </span>
          <h2>No badges yet</h2>
          <p>
            Finish a round to unlock your first badge. A flawless round or a
            three-answer streak is the quickest route.
          </p>
        </div>
      )}
    </section>
  )
}

export default BadgesView
