function AppHeader({ player, view, onNavigate }) {
  const navItems = [
    { id: 'home', label: 'Dashboard' },
    { id: 'leaderboard', label: 'Leaderboard' },
    { id: 'badges', label: 'Badges' }
  ]

  return (
    <header className="ss-header">
      <div className="ss-header-inner">
        <button
          type="button"
          className="ss-brand"
          onClick={() => onNavigate('home')}
          aria-label="SkillSprint dashboard"
        >
          <span className="ss-brand-mark" aria-hidden="true">
            <svg viewBox="0 0 24 24" role="presentation" focusable="false">
              <path
                d="M13.5 2 4 13.2h6.1L9.6 22 20 10.6h-6.3L13.5 2Z"
                fill="currentColor"
              />
            </svg>
          </span>
          <span className="ss-brand-text">
            <strong>SkillSprint</strong>
            <small>Gamified micro-learning</small>
          </span>
        </button>

        <nav className="ss-nav" aria-label="Primary">
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`ss-nav-link${view === item.id ? ' is-active' : ''}`}
              onClick={() => onNavigate(item.id)}
              aria-current={view === item.id ? 'page' : undefined}
            >
              {item.label}
            </button>
          ))}
        </nav>

        <div className="ss-player-chip">
          <span className="ss-avatar" aria-hidden="true">
            {player?.display_name?.trim().charAt(0).toUpperCase() || '?'}
          </span>
          <span className="ss-player-meta">
            <small>{player ? 'Signed in as' : 'Guest player'}</small>
            <strong>{player?.display_name || 'New challenger'}</strong>
          </span>
        </div>
      </div>
    </header>
  )
}

export default AppHeader
