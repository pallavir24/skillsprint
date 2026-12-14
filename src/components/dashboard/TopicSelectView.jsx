import { useState } from 'react'
import { buildModeOptions, MODE_META } from './progress.js'

const ROUND_LIMIT = 10

function TopicSelectView({ topics, hasPlayer, onStart, onGoHome, startError }) {
  const [selectedTopicName, setSelectedTopicName] = useState(topics[0]?.name || '')
  const [selectedMode, setSelectedMode] = useState('All')

  const selectedTopic =
    topics.find((topic) => topic.name === selectedTopicName) || null
  const modeOptions = buildModeOptions(selectedTopic)

  const availableInMode = selectedTopic
    ? selectedMode === 'All'
      ? selectedTopic.questionCount
      : selectedTopic.modeCounts[selectedMode] || 0
    : 0
  const roundLength = Math.min(ROUND_LIMIT, availableInMode)

  function handleTopicSelect(topic) {
    setSelectedTopicName(topic.name)
    if (selectedMode !== 'All' && !topic.modes.includes(selectedMode)) {
      setSelectedMode('All')
    }
  }

  return (
    <section className="ss-page">
      <div className="ss-page-head">
        <div>
          <button type="button" className="ss-back-btn" onClick={onGoHome}>
            ← Back to dashboard
          </button>
          <p className="ss-kicker">New round</p>
          <h1>Choose your topic</h1>
          <p className="ss-page-intro">
            Pick a subject and a game mode. Every round pulls live challenges
            from the existing question bank.
          </p>
        </div>
        <div className="ss-round-summary-top">
          <span className="ss-pill">{roundLength} questions</span>
          <span className="ss-pill">Timed</span>
        </div>
      </div>

      <div className="ss-select-layout">
        <div className="ss-topic-grid">
          {topics.map((topic) => {
            const isSelected = topic.name === selectedTopicName

            return (
              <button
                key={topic.name}
                type="button"
                className={`ss-topic-card tone-${topic.tone}${
                  isSelected ? ' is-selected' : ''
                }`}
                onClick={() => handleTopicSelect(topic)}
                aria-pressed={isSelected}
              >
                <span className="ss-topic-icon" aria-hidden="true">
                  {topic.icon}
                </span>
                <span className="ss-topic-body">
                  <span className="ss-topic-head">
                    <strong>{topic.name}</strong>
                    {isSelected && (
                      <span className="ss-check" aria-hidden="true">
                        ✓
                      </span>
                    )}
                  </span>
                  <span className="ss-topic-desc">{topic.description}</span>
                  <span className="ss-topic-meta">
                    <span>{topic.questionCount} challenges</span>
                    <span aria-hidden="true">·</span>
                    <span>{topic.modes.length} modes</span>
                  </span>
                </span>
              </button>
            )
          })}
        </div>

        <aside className="ss-card ss-setup-panel" aria-label="Round setup">
          <p className="ss-kicker">Round setup</p>
          <h2>{selectedTopic?.name || 'Select a topic'}</h2>

          {selectedTopic && (
            <div className="ss-mode-list" role="group" aria-label="Game mode">
              {modeOptions.map((mode) => (
                <button
                  key={mode.value}
                  type="button"
                  className={`ss-mode-btn${
                    selectedMode === mode.value ? ' is-active' : ''
                  }`}
                  onClick={() => setSelectedMode(mode.value)}
                  aria-pressed={selectedMode === mode.value}
                >
                  <span>{mode.label}</span>
                  <small>
                    {mode.value === 'All'
                      ? 'Mixed practice'
                      : MODE_META[mode.value]?.description}
                  </small>
                </button>
              ))}
            </div>
          )}

          <dl className="ss-setup-details">
            <div>
              <dt>Questions</dt>
              <dd>{roundLength}</dd>
            </div>
            <div>
              <dt>XP per correct answer</dt>
              <dd>100 + speed bonus</dd>
            </div>
            <div>
              <dt>Streak bonuses</dt>
              <dd>1.5× / 2×</dd>
            </div>
          </dl>

          {!hasPlayer && (
            <p className="ss-inline-note">
              Create a player profile from the dashboard to save XP and appear on
              the leaderboard.
            </p>
          )}

          {startError && <p className="ss-form-error">{startError}</p>}

          <button
            type="button"
            className="ss-btn ss-btn-primary ss-btn-block"
            onClick={() => onStart(selectedTopic?.name, selectedMode)}
            disabled={!selectedTopic || roundLength === 0 || !hasPlayer}
          >
            Start Game
            <span aria-hidden="true">→</span>
          </button>

          {!hasPlayer && (
            <button type="button" className="ss-btn ss-btn-ghost ss-btn-block" onClick={onGoHome}>
              Create a profile first
            </button>
          )}
        </aside>
      </div>
    </section>
  )
}

export default TopicSelectView
