import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import questionsJson from '../../data/questions.json'
import { createGameSession, submitAnswer, generateMasteryReport } from '../../engine/gameEngine.js'
import { GAME_MODES, TOPICS } from '../../engine/schema.js'
import {
    clearActiveGame,
    loadGameProgress,
    saveGamePreferences,
    saveGameProgress,
} from '../../services/gameProgressService.js'
import {
    clearQuizHistory,
    loadQuizHistory,
    saveQuizAttempt,
} from '../../services/quizHistoryService.js'
import {
    createPlayer,
    getSavedPlayer,
    updatePlayerName,
} from '../../services/playerService.js'
import { saveGameSession } from '../../services/sessionService.js'

const ROUND_SECONDS = 30

function createAttemptId() {
    return globalThis.crypto?.randomUUID?.() ??
        `${Date.now()}-${Math.random().toString(36).slice(2)}`
}

const MODE_DETAILS = [
    {
        value: GAME_MODES.SPRINT,
        title: 'Concept Sprint',
        subtitle: 'Fast multiple-choice questions',
        detail: 'Think fast. Learn something new.',
        icon: '⚡',
    },
    {
        value: GAME_MODES.BUG,
        title: 'Spot the Bug',
        subtitle: 'Find the faulty line',
        detail: 'Read the code. Catch the flaw.',
        icon: '⌘',
    },
    {
        value: GAME_MODES.SEQUENCE,
        title: 'Sequence Builder',
        subtitle: 'Arrange logical steps',
        detail: 'Put each step in its right place.',
        icon: '↕',
    },
]

const TOPIC_DETAILS = {
    Python: { icon: '🐍', color: 'python', description: 'Build fluency with code, data types and Python patterns.' },
    'Data Science': { icon: '📊', color: 'data', description: 'Explore datasets, models and the ideas behind them.' },
    'Web Development': { icon: '🌐', color: 'web', description: 'Sharpen your skills across the modern web stack.' },
    'SQL & Logic': { icon: '🧩', color: 'sql', description: 'Think in queries, algorithms and clear logic.' },
}

function ModeIcon({ mode }) {
    return MODE_DETAILS.find((item) => item.value === mode)?.icon ?? '⚡'
}

function StorageNotice({ warning }) {
    if (!warning) return null

    return <p className="storage-notice" role="status">{warning}</p>
}

function ThemeToggle({ theme, onToggleTheme }) {
    const nextTheme = theme === 'dark' ? 'light' : 'dark'

    return (
        <button
            type="button"
            className="theme-toggle"
            onClick={onToggleTheme}
            aria-label={`Switch to ${nextTheme} theme`}
            title={`Switch to ${nextTheme} theme`}
        >
            <span aria-hidden="true">{theme === 'dark' ? '☀' : '☾'}</span>
        </button>
    )
}

function BrandHeader({ subtitle, theme, onToggleTheme, compact = false }) {
    const Tag = compact ? 'div' : 'header'

    return (
        <Tag className={`brand-header${compact ? ' compact' : ''}`}>
            <img className="brand-mark" src="/favicon.svg" alt="SkillSprint" />
            <div>
                <p>SkillSprint</p>
                <span>{subtitle}</span>
            </div>
            <ThemeToggle theme={theme} onToggleTheme={onToggleTheme} />
        </Tag>
    )
}

function QuizHistory({ attempts, warning, onClear }) {
    const [showAll, setShowAll] = useState(false)
    const visibleAttempts = showAll ? attempts : attempts.slice(0, 5)

    return (
        <section className="quiz-history" aria-labelledby="quiz-history-title">
            <div className="quiz-history-heading">
                <div>
                    <p className="eyebrow">YOUR ACTIVITY</p>
                    <h2 id="quiz-history-title">Recent quiz attempts</h2>
                </div>
                {attempts.length > 0 && (
                    <button type="button" className="secondary-button history-clear-button" onClick={onClear}>
                        Clear history
                    </button>
                )}
            </div>
            <StorageNotice warning={warning} />
            {attempts.length === 0 ? (
                <p className="quiz-history-empty">Completed quizzes will appear here with your score and accuracy.</p>
            ) : (
                <>
                    <div className="quiz-history-list">
                        {visibleAttempts.map((attempt) => {
                            const modeDetails = MODE_DETAILS.find((item) => item.value === attempt.mode)
                            return (
                                <article className="quiz-history-item" key={attempt.id}>
                                    <div className="quiz-history-info">
                                        <span className="quiz-history-subject">
                                            {TOPIC_DETAILS[attempt.topic].icon} {attempt.topic}
                                        </span>
                                        <strong>{modeDetails.title}</strong>
                                        <time dateTime={new Date(attempt.completedAt).toISOString()}>
                                            {new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' })
                                                .format(attempt.completedAt)}
                                        </time>
                                    </div>
                                    <div className="quiz-history-result">
                                        <strong>{attempt.accuracy}%</strong>
                                        <span>{attempt.correctCount}/{attempt.totalQuestions} correct · {attempt.totalXP} XP</span>
                                    </div>
                                </article>
                            )
                        })}
                    </div>
                    {attempts.length > 5 && (
                        <button
                            type="button"
                            className="history-expand-button"
                            onClick={() => setShowAll((expanded) => !expanded)}
                        >
                            {showAll ? 'Show recent only' : `Show all ${attempts.length} attempts`}
                        </button>
                    )}
                </>
            )}
        </section>
    )
}

function getTopicProgress(topic, attempts) {
    const topicQuestions = questionsJson.filter((question) =>
        question.topic === topic ||
        (topic === 'Web Development' && question.topic === 'Web Dev')
    )
    const availableQuestionIds = new Set(topicQuestions.map((question) => question.id))
    const practicedQuestionIds = new Set()
    let legacyQuestionCount = 0

    attempts
        .filter((attempt) => attempt.topic === topic)
        .forEach((attempt) => {
            if (Array.isArray(attempt.questionIds)) {
                attempt.questionIds.forEach((questionId) => {
                    if (availableQuestionIds.has(questionId)) practicedQuestionIds.add(questionId)
                })
            } else {
                legacyQuestionCount += attempt.totalQuestions
            }
        })

    const practiced = Math.min(
        topicQuestions.length,
        practicedQuestionIds.size + legacyQuestionCount
    )

    return topicQuestions.length
        ? Math.round((practiced / topicQuestions.length) * 100)
        : 0
}

function ContinueLearning({ attempts, onContinue }) {
    return (
        <section className="continue-learning" aria-labelledby="continue-learning-title">
            <h2 id="continue-learning-title">Continue learning</h2>
            <div className="continue-learning-list">
                {TOPICS.map((topic) => {
                    const progress = getTopicProgress(topic, attempts)
                    const latestAttempt = attempts.find((attempt) => attempt.topic === topic)
                    const details = TOPIC_DETAILS[topic]

                    return (
                        <button
                            type="button"
                            className="learning-row"
                            key={topic}
                            onClick={() => onContinue(topic, latestAttempt?.mode ?? GAME_MODES.SPRINT)}
                            aria-label={`Continue ${topic}, ${progress}% of its questions practiced`}
                        >
                            <span className="learning-play" aria-hidden="true">▶</span>
                            <span className="learning-topic">
                                <span className={`learning-topic-icon ${details.color}`} aria-hidden="true">{details.icon}</span>
                                <span>{topic}</span>
                            </span>
                            <span className="learning-progress">
                                <strong>{progress}%</strong>
                                <span className="learning-progress-track" aria-hidden="true">
                                    <span style={{ width: `${progress}%` }} />
                                </span>
                            </span>
                        </button>
                    )
                })}
            </div>
        </section>
    )
}

function FeedbackModal({ feedback, onContinue, isComplete }) {
    if (!feedback) return null

    return (
        <div className="feedback-backdrop" role="presentation">
            <section className="feedback-modal" role="dialog" aria-modal="true" aria-labelledby="feedback-title">
                <div className={`feedback-mark ${feedback.isCorrect ? 'correct' : 'incorrect'}`}>
                    {feedback.isCorrect ? '✓' : '×'}
                </div>
                <p className="feedback-kicker">{feedback.isCorrect ? 'NICE WORK' : 'GOOD ATTEMPT'}</p>
                <h2 id="feedback-title">{feedback.isCorrect ? 'Correct answer' : 'Not quite'}</h2>
                <p className="feedback-explanation">{feedback.explanation}</p>
                {feedback.isCorrect && <div className="points-earned">+{feedback.pointsEarned} XP</div>}
                <button className="primary-button" onClick={onContinue}>
                    {isComplete ? 'View results' : 'Next question'}
                </button>
            </section>
        </div>
    )
}

function Countdown({ seconds, maxSeconds }) {
    const percentage = Math.max(0, (seconds / maxSeconds) * 100)
    const urgent = seconds <= 10

    return (
        <div className={`countdown ${urgent ? 'urgent' : ''}`} aria-label={`${seconds} seconds remaining`}>
            <svg viewBox="0 0 44 44" aria-hidden="true">
                <circle className="countdown-track" cx="22" cy="22" r="18" />
                <circle
                    className="countdown-ring"
                    cx="22"
                    cy="22"
                    r="18"
                    pathLength="100"
                    style={{ strokeDasharray: `${percentage} 100` }}
                />
            </svg>
            <strong>{seconds}</strong>
        </div>
    )
}

function SprintQuestion({ question, selected, onSelect }) {
    return (
        <div className="answer-grid">
            {question.options.map((option, index) => (
                <button
                    key={option}
                    type="button"
                    className={`answer-card ${selected === index ? 'selected' : ''}`}
                    onClick={() => onSelect(index)}
                    aria-pressed={selected === index}
                >
                    <span className="option-letter">{String.fromCharCode(65 + index)}</span>
                    <span>{option}</span>
                </button>
            ))}
        </div>
    )
}

function BugQuestion({ question, selected, onSelect }) {
    const lines = (question.codeSnippet || '').split('\n')
    const selectedOption = selected === null ? null : question.options[selected]
    const selectedLineMatch = selectedOption?.match(/Line\s+(\d+)/i)
    const selectedLine = selectedLineMatch ? Number(selectedLineMatch[1]) - 1 : null

    return (
        <div className="bug-layout">
            <div className="code-card">
                <div className="code-card-header">
                    <span className="window-dot red" />
                    <span className="window-dot amber" />
                    <span className="window-dot green" />
                    <span>faulty-code.txt</span>
                </div>
                <div className="code-lines">
                    {lines.map((line, index) => (
                        <button
                            type="button"
                            className={`code-line ${selectedLine === index ? 'selected' : ''}`}
                            key={`${index}-${line}`}
                            onClick={() => {
                                const lineNumber = index + 1
                                const optionIndex = question.options.findIndex((option) =>
                                    new RegExp(`Line\\s+${lineNumber}(?:\\b|:)`, 'i').test(option)
                                )
                                onSelect(optionIndex >= 0 ? optionIndex : null)
                            }}
                            aria-label={`Select line ${index + 1}`}
                            aria-pressed={selectedLine === index}
                        >
                            <span className="line-number">{index + 1}</span>
                            <code>{line.replace(/^\d+:\s*/, '')}</code>
                        </button>
                    ))}
                </div>
            </div>
            <div className="line-options">
                <p>Which line contains the bug?</p>
                {question.options.map((option, index) => (
                    <button
                        type="button"
                        key={option}
                        className={`line-option ${selected === index ? 'selected' : ''}`}
                        onClick={() => onSelect(index)}
                        aria-pressed={selected === index}
                    >
                        {option}
                    </button>
                ))}
            </div>
        </div>
    )
}

function SequenceQuestion({ items, onMove, onDrag }) {
    const dragItem = useRef(null)

    function handleDrop(targetIndex) {
        if (dragItem.current !== null) onDrag(dragItem.current, targetIndex)
        dragItem.current = null
    }

    return (
        <div className="sequence-list" aria-label="Sequence steps">
            {items.map((item, index) => (
                <div
                    className="sequence-card"
                    key={item.originalIdx}
                    draggable
                    onDragStart={() => { dragItem.current = index }}
                    onDragOver={(event) => event.preventDefault()}
                    onDragEnter={(event) => event.preventDefault()}
                    onDrop={() => handleDrop(index)}
                >
                    <span className="sequence-index">{index + 1}</span>
                    <span className="drag-handle" aria-hidden="true">⠿</span>
                    <span className="sequence-text">{item.text}</span>
                    <div className="sequence-controls">
                        <button type="button" onClick={() => onMove(index, -1)} disabled={index === 0} aria-label={`Move step ${index + 1} up`}>↑</button>
                        <button type="button" onClick={() => onMove(index, 1)} disabled={index === items.length - 1} aria-label={`Move step ${index + 1} down`}>↓</button>
                    </div>
                </div>
            ))}
        </div>
    )
}

function PlayerIdentityBar({ player, onUpdatePlayerName }) {
    const [editing, setEditing] = useState(false)
    const [draftName, setDraftName] = useState('')
    const [saving, setSaving] = useState(false)
    const [error, setError] = useState(null)

    function startEditing() {
        setDraftName(player?.display_name || 'Guest Sprinter')
        setError(null)
        setEditing(true)
    }

    function cancelEditing() {
        setEditing(false)
        setError(null)
    }

    async function handleSubmit(event) {
        event.preventDefault()
        const trimmed = draftName.trim()
        if (!trimmed) {
            setError('Display name cannot be empty.')
            return
        }

        setSaving(true)
        setError(null)
        const result = await onUpdatePlayerName(trimmed)
        setSaving(false)

        if (!result?.success) {
            setError(result?.error || 'Could not update display name.')
            return
        }

        setEditing(false)
    }

    return (
        <div className="player-identity-bar">
            {editing ? (
                <form className="player-edit-form" onSubmit={handleSubmit}>
                    <input
                        type="text"
                        value={draftName}
                        onChange={(event) => setDraftName(event.target.value)}
                        placeholder="Enter display name"
                        aria-label="Display name"
                        maxLength={40}
                        disabled={saving}
                        autoFocus
                    />
                    <button
                        type="submit"
                        className="player-save-button"
                        disabled={saving || !draftName.trim()}
                    >
                        {saving ? 'Saving...' : 'Save'}
                    </button>
                    <button
                        type="button"
                        className="player-cancel-button"
                        onClick={cancelEditing}
                        disabled={saving}
                    >
                        Cancel
                    </button>
                </form>
            ) : (
                <div className="player-identity-display">
                    <span>
                        Playing as <strong>{player?.display_name || 'Guest Sprinter'}</strong>
                    </span>
                    <button
                        type="button"
                        className="player-edit-button"
                        onClick={startEditing}
                    >
                        Edit name
                    </button>
                </div>
            )}
            {error && <p className="player-edit-error" role="alert">{error}</p>}
        </div>
    )
}

function SetupScreen({
    topic,
    mode,
    onTopic,
    onMode,
    onStart,
    warning,
    theme,
    onToggleTheme,
    quizAttempts,
    historyWarning,
    onClearHistory,
    onContinueLearning,
    player,
    onUpdatePlayerName,
}) {
    return (
        <main className="arena-shell setup-shell">
            <BrandHeader subtitle="Game Arena" theme={theme} onToggleTheme={onToggleTheme} />
            <section className="setup-panel">
                <p className="eyebrow">CHOOSE YOUR CHALLENGE</p>
                <h1>Ready for a quick sprint?</h1>
                <p className="setup-intro">Pick a subject, choose your play style, and make every minute count.</p>
                <PlayerIdentityBar player={player} onUpdatePlayerName={onUpdatePlayerName} />
                <StorageNotice warning={warning} />
                <div className="setup-section">
                    <div className="section-heading">
                        <label id="subject-label">Choose a subject</label>
                        <span>01 / 02</span>
                    </div>
                    <div className="option-row" role="group" aria-labelledby="subject-label">
                        {TOPICS.map((item) => {
                            const details = TOPIC_DETAILS[item]
                            return (
                                <button
                                    type="button"
                                    key={item}
                                    className={`subject-card ${details.color} ${topic === item ? 'active' : ''}`}
                                    onClick={() => onTopic(item)}
                                    aria-pressed={topic === item}
                                >
                                    <span className="subject-icon" aria-hidden="true">{details.icon}</span>
                                    <span className="subject-copy">
                                        <strong>{item}</strong>
                                        <small>{details.description}</small>
                                    </span>
                                    <span className="selected-check" aria-hidden="true">✓</span>
                                </button>
                            )
                        })}
                    </div>
                </div>
                <div className="setup-section">
                    <div className="section-heading">
                        <label id="mode-label">Choose a game mode</label>
                        <span>02 / 02</span>
                    </div>
                    <div className="mode-row" role="group" aria-labelledby="mode-label">
                        {MODE_DETAILS.map((item) => (
                            <button
                                type="button"
                                key={item.value}
                                className={`mode-card mode-${item.value} ${mode === item.value ? 'active' : ''}`}
                                onClick={() => onMode(item.value)}
                                aria-pressed={mode === item.value}
                            >
                                <span className="mode-icon" aria-hidden="true">{item.icon}</span>
                                <span className="mode-card-copy">
                                    <strong>{item.title}</strong>
                                    <small>{item.subtitle}</small>
                                    <span className="mode-detail">{item.detail}</span>
                                </span>
                                <span className="selected-check" aria-hidden="true">✓</span>
                            </button>
                        ))}
                    </div>
                </div>
                <button className="primary-button start-button" onClick={onStart}>
                    <span className="start-label">Start your round</span><span className="start-arrow">→</span>
                </button>
            </section>
            <QuizHistory attempts={quizAttempts} warning={historyWarning} onClear={onClearHistory} />
            <ContinueLearning attempts={quizAttempts} onContinue={onContinueLearning} />
        </main>
    )
}

function QuizStartScreen({ topic, mode, questionCount, onBack, onStart, warning, theme, onToggleTheme }) {
    const topicDetails = TOPIC_DETAILS[topic]
    const modeDetails = MODE_DETAILS.find((item) => item.value === mode)
    const modeInstructions = {
        [GAME_MODES.SPRINT]: 'Choose the best answer before the countdown ends. Faster correct answers earn more XP.',
        [GAME_MODES.BUG]: 'Inspect the snippet, select the line you believe is faulty, and submit your choice.',
        [GAME_MODES.SEQUENCE]: 'Reorder the steps into a logical sequence, then submit when you are ready.',
    }

    return (
        <main className="arena-shell setup-shell quiz-start-shell">
            <BrandHeader subtitle="Game Arena" theme={theme} onToggleTheme={onToggleTheme} />
            <section className="quiz-start-card">
                <p className="eyebrow">YOUR NEXT SPRINT</p>
                <div className="quiz-start-identity">
                    <span className={`quiz-start-icon ${topicDetails.color}`} aria-hidden="true">{topicDetails.icon}</span>
                    <div>
                        <strong>{topic}</strong>
                        <span>{modeDetails.icon} {modeDetails.title}</span>
                    </div>
                </div>
                <h1>Ready to start your quiz?</h1>
                <p className="quiz-start-intro">Take a moment to review your challenge. Your timer starts when you enter the first question.</p>
                <StorageNotice warning={warning} />
                <div className="quiz-start-metrics" aria-label="Quiz details">
                    <div><strong>{questionCount}</strong><span>{questionCount === 1 ? 'Question' : 'Questions'}</span></div>
                    <div><strong>{ROUND_SECONDS}s</strong><span>Per question</span></div>
                    <div><strong>100 XP</strong><span>Base reward</span></div>
                </div>
                <div className="quiz-mode-brief">
                    <span className="quiz-mode-icon" aria-hidden="true">{modeDetails.icon}</span>
                    <div>
                        <h2>{modeDetails.title}</h2>
                        <p>{modeInstructions[mode]}</p>
                    </div>
                </div>
                <p className="quiz-save-note"><span aria-hidden="true">✓</span> Your progress saves automatically as you play.</p>
                <div className="quiz-start-actions">
                    <button type="button" className="secondary-button" onClick={onBack}>Back to setup</button>
                    <button type="button" className="primary-button" onClick={onStart} disabled={questionCount === 0}>
                        {questionCount === 0 ? 'No questions available' : 'Start quiz'} <span aria-hidden="true">→</span>
                    </button>
                </div>
            </section>
        </main>
    )
}

function ResumeScreen({ progress, onResume, onStartNew, warning, remainingSeconds, theme, onToggleTheme }) {
    const { session, topic, mode } = progress
    const modeDetail = MODE_DETAILS.find((item) => item.value === mode)

    return (
        <main className="arena-shell setup-shell resume-shell">
            <BrandHeader subtitle="Game Arena" theme={theme} onToggleTheme={onToggleTheme} />
            <section className="resume-card">
                <div className="resume-orbit" aria-hidden="true">↗</div>
                <p className="eyebrow">YOUR PROGRESS IS SAFE</p>
                <h1>Welcome back!<br />Ready to continue?</h1>
                <p className="resume-intro">Your round is right where you left it. Jump back in whenever you’re ready.</p>
                <StorageNotice warning={warning} />
                <div className="resume-summary">
                    <div className={`resume-subject ${TOPIC_DETAILS[topic].color}`}>
                        <span className="subject-icon" aria-hidden="true">{TOPIC_DETAILS[topic].icon}</span>
                        <span><small>SUBJECT</small><strong>{topic}</strong></span>
                    </div>
                    <div className="resume-subject resume-mode">
                        <span className="subject-icon" aria-hidden="true">{modeDetail.icon}</span>
                        <span><small>GAME MODE</small><strong>{modeDetail.title}</strong></span>
                    </div>
                </div>
                <div className="resume-progress">
                    <div className="resume-progress-heading">
                        <span>Round progress</span>
                        <strong>{session.currentIndex} of {session.questions.length} questions</strong>
                    </div>
                    <div className="progress-track">
                        <div style={{ width: `${(session.currentIndex / session.questions.length) * 100}%` }} />
                    </div>
                    <div className="resume-meta">
                        <span>{session.history.length} completed</span>
                        <span>{session.score} XP · {session.streak} streak</span>
                        <span>{progress.submitted ? 'Answer feedback ready' : `${remainingSeconds ?? ROUND_SECONDS}s on this question`}</span>
                    </div>
                </div>
                <button className="primary-button resume-button" onClick={onResume}>
                    Resume game <span>→</span>
                </button>
                <button className="secondary-button new-game-button" onClick={onStartNew}>
                    Start a new game
                </button>
            </section>
        </main>
    )
}

export default function GameArena({ onComplete, theme, onToggleTheme, player: playerProp, onPlayerChange }) {
    const [initialProgress] = useState(loadGameProgress)
    const [initialQuizHistory] = useState(loadQuizHistory)
    const [topic, setTopic] = useState(initialProgress.preferences?.topic ?? TOPICS[0])
    const [mode, setMode] = useState(initialProgress.preferences?.mode ?? GAME_MODES.SPRINT)
    const [started, setStarted] = useState(false)
    const [quizReady, setQuizReady] = useState(false)
    const [session, setSession] = useState(null)
    const [selected, setSelected] = useState(null)
    const [sequence, setSequence] = useState([])
    const [seconds, setSeconds] = useState(ROUND_SECONDS)
    const [timerDeadlineAt, setTimerDeadlineAt] = useState(null)
    const [feedback, setFeedback] = useState(null)
    const [submitted, setSubmitted] = useState(false)
    const [restorableGame, setRestorableGame] = useState(initialProgress.activeGame)
    const [storageWarning, setStorageWarning] = useState(initialProgress.warning ?? null)
    const [quizAttempts, setQuizAttempts] = useState(initialQuizHistory.attempts)
    const [historyWarning, setHistoryWarning] = useState(initialQuizHistory.warning ?? null)
    const [localPlayer, setLocalPlayer] = useState(playerProp ?? null)
    const [cloudSaveStatus, setCloudSaveStatus] = useState('idle')
    const [cloudSaveError, setCloudSaveError] = useState(null)
    const submittedRef = useRef(false)
    const progressRef = useRef(null)
    const roundIdRef = useRef(null)
    const savedSessionAttemptIdsRef = useRef(new Set())
    const ensurePlayerPromiseRef = useRef(null)

    const player = playerProp !== undefined ? playerProp : localPlayer
    const playerRef = useRef(player)

    useEffect(() => {
        playerRef.current = player
    }, [player])

    const ensurePlayer = useCallback(async () => {
        if (playerRef.current?.id) return playerRef.current
        if (ensurePlayerPromiseRef.current) return ensurePlayerPromiseRef.current

        ensurePlayerPromiseRef.current = (async () => {
            try {
                let res = await getSavedPlayer()
                if (res?.success && !res.player) {
                    res = await createPlayer('Guest Sprinter')
                }
                if (res?.success && res?.player) {
                    playerRef.current = res.player
                    setLocalPlayer(res.player)
                    onPlayerChange?.(res.player)
                    return res.player
                }
                return null
            } finally {
                ensurePlayerPromiseRef.current = null
            }
        })()

        return ensurePlayerPromiseRef.current
    }, [onPlayerChange])

    useEffect(() => {
        if (playerProp !== undefined) return undefined

        ensurePlayer().catch((error) => {
            console.warn('Could not initialize player:', error)
        })
        return undefined
    }, [playerProp, ensurePlayer])

    const handleUpdatePlayerName = useCallback(async (nextName) => {
        const trimmed = nextName.trim()
        if (!trimmed) {
            return { success: false, error: 'Name is required' }
        }

        let result
        if (playerRef.current?.id) {
            result = await updatePlayerName(playerRef.current.id, trimmed)
        } else {
            const existing = await getSavedPlayer()
            if (existing?.success && existing?.player?.id) {
                result = await updatePlayerName(existing.player.id, trimmed)
            } else {
                result = await createPlayer(trimmed)
            }
        }

        if (result?.success && result?.player) {
            playerRef.current = result.player
            setLocalPlayer(result.player)
            onPlayerChange?.(result.player)
        }
        return result
    }, [onPlayerChange])

    const persistCompletedRoundSession = useCallback(async ({
        attemptId,
        subject,
        gameMode,
        totalQuestions,
        correctAnswers,
        xpEarned,
        durationSeconds,
    }) => {
        if (savedSessionAttemptIdsRef.current.has(attemptId)) return
        savedSessionAttemptIdsRef.current.add(attemptId)

        setCloudSaveStatus('saving')
        setCloudSaveError(null)

        try {
            const activePlayer = await ensurePlayer()
            if (!activePlayer?.id) {
                setCloudSaveStatus('error')
                setCloudSaveError('Could not initialize player profile for leaderboard sync.')
                return
            }

            const result = await saveGameSession({
                player_id: activePlayer.id,
                subject,
                game_mode: gameMode,
                total_questions: Math.trunc(totalQuestions),
                correct_answers: Math.trunc(correctAnswers),
                xp_earned: Math.round(xpEarned),
                duration_seconds: Math.max(0, Math.round(durationSeconds)),
            })

            if (result?.success) {
                setCloudSaveStatus(result.offline ? 'offline' : 'saved')
                setCloudSaveError(null)
            } else {
                setCloudSaveStatus('error')
                setCloudSaveError(result?.error || 'Could not sync round to leaderboard.')
            }
        } catch (error) {
            setCloudSaveStatus('error')
            setCloudSaveError(error?.message || 'Could not sync round to leaderboard.')
        }
    }, [ensurePlayer])

    const currentQuestion = session?.questions?.[session.currentIndex]
    const progress = session?.questions?.length
        ? (session.currentIndex / session.questions.length) * 100
        : 0
    const questionCount = useMemo(() => Math.min(9, questionsJson.filter((question) =>
        (question.topic === topic ||
            (topic === 'Web Development' && question.topic === 'Web Dev')) &&
        question.mode === mode
    ).length), [topic, mode])

    const handleSubmit = useCallback((fromTimeout = false) => {
        if (submittedRef.current || !session || !currentQuestion) return

        let answer = selected
        if (currentQuestion.mode === GAME_MODES.SEQUENCE) {
            answer = sequence.map((item) => item.originalIdx)
        }

        const remaining = timerDeadlineAt === null
            ? seconds
            : Math.max(0, Math.ceil((timerDeadlineAt - Date.now()) / 1000))
        const timedOut = fromTimeout || remaining <= 0
        if (!timedOut && answer === null) return

        submittedRef.current = true
        setSubmitted(true)
        const result = submitAnswer(session, timedOut ? null : answer, timedOut ? 0 : remaining)
        setSession(result.nextSession)
        setFeedback(result.feedback)

        if (result.nextSession.isComplete) {
            if (result.nextSession.history.length > 0) {
                const completedAt = Date.now()
                const attemptId = roundIdRef.current ?? createAttemptId()
                roundIdRef.current = attemptId
                const report = generateMasteryReport(result.nextSession)
                const durationSeconds = Math.max(
                    0,
                    Math.round(
                        result.nextSession.history.reduce(
                            (total, answer) => total + ROUND_SECONDS -
                                Math.min(ROUND_SECONDS, Math.max(0, answer.timeLeftSeconds)),
                            0
                        )
                    )
                )
                const attempt = {
                    id: attemptId,
                    topic,
                    mode,
                    completedAt,
                    totalQuestions: report.totalQuestions,
                    questionIds: result.nextSession.history.map((answer) => answer.questionId),
                    correctCount: report.correctCount,
                    accuracy: report.accuracy,
                    totalXP: report.totalXP,
                    maxStreak: report.maxStreak,
                    durationSeconds,
                }
                const historySave = saveQuizAttempt(attempt)
                if (historySave.success) {
                    setQuizAttempts(historySave.attempts)
                    setHistoryWarning(historySave.warning ?? null)
                } else {
                    setHistoryWarning(historySave.error)
                }

                persistCompletedRoundSession({
                    attemptId,
                    subject: topic,
                    gameMode: mode,
                    totalQuestions: report.totalQuestions,
                    correctAnswers: report.correctCount,
                    xpEarned: report.totalXP,
                    durationSeconds,
                })
            }

            const saved = clearActiveGame()
            if (!saved.success) setStorageWarning(saved.error)
            setRestorableGame(null)
        }
    }, [session, currentQuestion, selected, sequence, seconds, timerDeadlineAt, topic, mode, persistCompletedRoundSession])

    useEffect(() => {
        if (!started || !currentQuestion || submitted || feedback || timerDeadlineAt === null) return undefined

        const updateRemaining = () => {
            const remaining = Math.max(0, Math.ceil((timerDeadlineAt - Date.now()) / 1000))
            setSeconds((previous) => previous === remaining ? previous : remaining)
        }

        updateRemaining()
        const timer = window.setInterval(updateRemaining, 250)
        return () => window.clearInterval(timer)
    }, [started, currentQuestion, submitted, feedback, timerDeadlineAt])

    useEffect(() => {
        if (started && seconds === 0 && !submittedRef.current && !feedback) {
            handleSubmit(true)
        }
    }, [seconds, started, feedback, handleSubmit])

    const activeProgress = useMemo(() => started && session && !session.isComplete
        ? {
            started: true,
            topic,
            mode,
            session,
            selected,
            sequence,
            feedback,
            submitted,
            timerDeadlineAt,
        }
        : null, [started, session, topic, mode, selected, sequence, feedback, submitted, timerDeadlineAt])

    useEffect(() => {
        progressRef.current = activeProgress
    }, [activeProgress])

    useEffect(() => {
        if (!activeProgress) return undefined

        const saved = saveGameProgress(activeProgress)
        const updateWarning = window.setTimeout(
            () => setStorageWarning(saved.success ? null : saved.error),
            0
        )
        return () => window.clearTimeout(updateWarning)
    }, [activeProgress])

    useEffect(() => {
        function persistOnLeave() {
            if (!progressRef.current) return
            const saved = saveGameProgress(progressRef.current)
            if (!saved.success) setStorageWarning(saved.error)
        }

        document.addEventListener('visibilitychange', persistOnLeave)
        window.addEventListener('pagehide', persistOnLeave)
        return () => {
            document.removeEventListener('visibilitychange', persistOnLeave)
            window.removeEventListener('pagehide', persistOnLeave)
        }
    }, [])

    function updateTopic(value) {
        setTopic(value)
        const saved = saveGamePreferences({ topic: value, mode })
        if (!saved.success) setStorageWarning(saved.error)
        else setStorageWarning(null)
    }

    function updateMode(value) {
        setMode(value)
        const saved = saveGamePreferences({ topic, mode: value })
        if (!saved.success) setStorageWarning(saved.error)
        else setStorageWarning(null)
    }

    function clearHistory() {
        if (!window.confirm('Clear all saved quiz history? This cannot be undone.')) return

        const result = clearQuizHistory()
        if (!result.success) {
            setHistoryWarning(result.error)
            return
        }

        setQuizAttempts([])
        setHistoryWarning(null)
    }

    function continueLearning(nextTopic, nextMode) {
        setTopic(nextTopic)
        setMode(nextMode)
        setQuizReady(true)
        const saved = saveGamePreferences({ topic: nextTopic, mode: nextMode })
        if (!saved.success) setStorageWarning(saved.error)
        else setStorageWarning(null)
    }

    function startRound() {
        const newSession = createGameSession(questionsJson, { topic, mode, limit: 9 })
        roundIdRef.current = createAttemptId()
        setCloudSaveStatus('idle')
        setCloudSaveError(null)
        setSession(newSession)
        setSelected(null)
        setSequence(newSession.questions[0]?.mode === GAME_MODES.SEQUENCE
            ? newSession.questions[0].shuffledSequence
            : [])
        setSeconds(ROUND_SECONDS)
        setTimerDeadlineAt(Date.now() + ROUND_SECONDS * 1000)
        setFeedback(null)
        setSubmitted(false)
        submittedRef.current = false
        setRestorableGame(null)
        setQuizReady(false)
        setStarted(true)
    }

    function showQuizStart() {
        setQuizReady(true)
    }

    function resumeGame() {
        const saved = restorableGame
        if (!saved) return

        roundIdRef.current = createAttemptId()
        setCloudSaveStatus('idle')
        setCloudSaveError(null)
        setTopic(saved.topic)
        setMode(saved.mode)
        setSession(saved.session)
        setSelected(saved.selected)
        setSequence(saved.sequence)
        setFeedback(saved.feedback)
        setSubmitted(saved.submitted)
        submittedRef.current = saved.submitted
        setTimerDeadlineAt(saved.timerDeadlineAt)
        setSeconds(saved.timerDeadlineAt === null
            ? ROUND_SECONDS
            : Math.max(0, Math.ceil((saved.timerDeadlineAt - Date.now()) / 1000)))
        setStarted(true)
    }

    function startNewFromResume() {
        if (!window.confirm('Start a new game? Your unfinished round and its progress will be deleted.')) return

        const saved = clearActiveGame()
        if (!saved.success) {
            setStorageWarning(saved.error)
            return
        }

        const nextTopic = restorableGame.topic
        const nextMode = restorableGame.mode
        setRestorableGame(null)
        setTopic(nextTopic)
        setMode(nextMode)
        setSession(null)
        setQuizReady(false)
        setStarted(false)
        const preferenceSave = saveGamePreferences({ topic: nextTopic, mode: nextMode })
        if (!preferenceSave.success) setStorageWarning(preferenceSave.error)
    }

    function abandonRound() {
        if (!window.confirm('Leave this round? Your saved progress will be deleted.')) return

        const saved = clearActiveGame()
        if (!saved.success) {
            setStorageWarning(saved.error)
            return
        }

        setRestorableGame(null)
        setQuizReady(false)
        setStarted(false)
        setSession(null)
        setFeedback(null)
        setSubmitted(false)
        submittedRef.current = false
    }

    function continueQuestion() {
        setFeedback(null)
        setSubmitted(false)
        submittedRef.current = false
        setSelected(null)

        if (session.isComplete) return

        const nextQuestion = session.questions[session.currentIndex]
        setSequence(nextQuestion.mode === GAME_MODES.SEQUENCE ? nextQuestion.shuffledSequence : [])
        setSeconds(ROUND_SECONDS)
        setTimerDeadlineAt(Date.now() + ROUND_SECONDS * 1000)
    }

    function moveSequence(index, offset) {
        const target = index + offset
        if (target < 0 || target >= sequence.length) return
        setSequence((items) => {
            const next = [...items]
                ;[next[index], next[target]] = [next[target], next[index]]
            return next
        })
    }

    function dragSequence(fromIndex, toIndex) {
        if (fromIndex === toIndex) return
        setSequence((items) => {
            const next = [...items]
            const [moved] = next.splice(fromIndex, 1)
            next.splice(toIndex, 0, moved)
            return next
        })
    }

    const report = useMemo(() => session?.isComplete ? generateMasteryReport(session) : null, [session])

    if (!started && restorableGame) {
        return (
            <ResumeScreen
                progress={restorableGame}
                onResume={resumeGame}
                onStartNew={startNewFromResume}
                warning={storageWarning}
                remainingSeconds={initialProgress.remainingSeconds}
                theme={theme}
                onToggleTheme={onToggleTheme}
            />
        )
    }

    if (!started && quizReady) {
        return (
            <QuizStartScreen
                topic={topic}
                mode={mode}
                questionCount={questionCount}
                onBack={() => setQuizReady(false)}
                onStart={startRound}
                warning={storageWarning}
                theme={theme}
                onToggleTheme={onToggleTheme}
            />
        )
    }

    if (!started) {
        return (
            <SetupScreen
                topic={topic}
                mode={mode}
                onTopic={updateTopic}
                onMode={updateMode}
                onStart={showQuizStart}
                warning={storageWarning}
                theme={theme}
                onToggleTheme={onToggleTheme}
                quizAttempts={quizAttempts}
                historyWarning={historyWarning}
                onClearHistory={clearHistory}
                onContinueLearning={continueLearning}
                player={player}
                onUpdatePlayerName={handleUpdatePlayerName}
            />
        )
    }

    if (!session?.questions?.length) {
        return (
            <main className="arena-shell empty-state">
                <ThemeToggle theme={theme} onToggleTheme={onToggleTheme} />
                <h1>No challenges found</h1>
                <p>There are no questions for this subject and mode yet.</p>
                <button className="primary-button" onClick={() => setStarted(false)}>Choose another round</button>
            </main>
        )
    }

    if (session.isComplete) {
        return (
            <main className="arena-shell completion-shell">
                <div className="completion-card">
                    <ThemeToggle theme={theme} onToggleTheme={onToggleTheme} />
                    <div className="completion-badge">★</div>
                    <p className="eyebrow">ROUND COMPLETE</p>
                    <h1>{report.accuracy >= 80 ? 'Excellent sprint!' : 'Sprint complete!'}</h1>
                    <div className="completion-stats">
                        <div><strong>{report.totalXP}</strong><span>XP earned</span></div>
                        <div><strong>{report.accuracy}%</strong><span>Accuracy</span></div>
                        <div><strong>{report.correctCount}/{report.totalQuestions}</strong><span>Correct</span></div>
                    </div>
                    <StorageNotice warning={historyWarning ?? storageWarning ?? cloudSaveError} />
                    {!historyWarning && <p className="quiz-history-saved" role="status">This attempt is saved in your quiz history.</p>}
                    {cloudSaveStatus === 'saving' && (
                        <p className="quiz-history-saved" role="status">Syncing round to leaderboard...</p>
                    )}
                    {cloudSaveStatus === 'saved' && (
                        <p className="quiz-history-saved" role="status">
                            Synced to leaderboard as {player?.display_name || 'Guest Sprinter'}.
                        </p>
                    )}
                    {cloudSaveStatus === 'offline' && (
                        <p className="quiz-history-saved" role="status">
                            Saved offline — will sync to leaderboard when back online.
                        </p>
                    )}
                    {onComplete && (
                        <button
                            className="primary-button"
                            onClick={() => onComplete({ subject: topic, gameMode: mode, report, durationSeconds: 0 })}
                        >
                            Save &amp; finish
                        </button>
                    )}
                    <button className="secondary-button" onClick={() => setStarted(false)}>Play another round</button>
                </div>
            </main>
        )
    }

    return (
        <main className="arena-shell">
            <header className="game-header">
                <BrandHeader compact subtitle={topic} theme={theme} onToggleTheme={onToggleTheme} />
                <div className="game-stats">
                    <div><span>XP</span><strong>{session.score}</strong></div>
                    <div><span>STREAK</span><strong>{session.streak}×</strong></div>
                    <button type="button" className="abandon-button" onClick={abandonRound}>End round</button>
                </div>
            </header>

            <section className="arena-panel">
                <StorageNotice warning={storageWarning} />
                <div className="progress-row">
                    <div>
                        <span>Question {session.currentIndex + 1}</span>
                        <strong>of {session.questions.length}</strong>
                    </div>
                    <Countdown seconds={seconds} maxSeconds={ROUND_SECONDS} />
                </div>
                <div className="progress-track"><div style={{ width: `${progress}%` }} /></div>

                <div className="question-heading">
                    <span className="mode-pill"><ModeIcon mode={currentQuestion.mode} /> {MODE_DETAILS.find((item) => item.value === currentQuestion.mode)?.title}</span>
                    {currentQuestion.subtopic && <span className="subtopic">{currentQuestion.subtopic}</span>}
                    <h1>{currentQuestion.prompt}</h1>
                </div>

                {currentQuestion.mode === GAME_MODES.SPRINT && (
                    <SprintQuestion question={currentQuestion} selected={selected} onSelect={setSelected} />
                )}
                {currentQuestion.mode === GAME_MODES.BUG && (
                    <BugQuestion question={currentQuestion} selected={selected} onSelect={setSelected} />
                )}
                {currentQuestion.mode === GAME_MODES.SEQUENCE && (
                    <SequenceQuestion items={sequence} onMove={moveSequence} onDrag={dragSequence} />
                )}

                <div className="submit-row">
                    <button
                        className="primary-button submit-button"
                        onClick={() => handleSubmit(false)}
                        disabled={submitted || (currentQuestion.mode !== GAME_MODES.SEQUENCE && selected === null)}
                    >
                        {submitted ? 'Submitted' : 'Submit answer'}
                    </button>
                </div>
            </section>

            <FeedbackModal feedback={feedback} onContinue={continueQuestion} isComplete={session.isComplete} />
        </main>
    )
}
