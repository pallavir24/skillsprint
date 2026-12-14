import { useCallback, useEffect, useRef, useState } from 'react'
import { GAME_MODES } from '../../engine/schema.js'
import { submitAnswer } from '../../engine/gameEngine.js'
import { formatMode } from './progress.js'

const SECONDS_PER_QUESTION = 15

/**
 * Temporary integration shell for the game arena module.
 * It only drives the existing engine (`submitAnswer`) and hands the completed
 * session to the dashboard. Replace with `components/arena/GameArena.jsx` once
 * the arena branch is merged; the props contract stays the same.
 */
function RoundScreen({ session: initialSession, topic, mode, onComplete, onExit }) {
  const [session, setSession] = useState(initialSession)
  const [timeLeft, setTimeLeft] = useState(SECONDS_PER_QUESTION)
  const [feedback, setFeedback] = useState(null)
  const [selectedIndex, setSelectedIndex] = useState(null)
  const [sequenceOrder, setSequenceOrder] = useState([])
  const lockedRef = useRef(false)

  const total = session.questions.length
  const displayedQuestion = feedback
    ? session.questions[session.currentIndex - 1]
    : session.questions[session.currentIndex]
  const isSequence = displayedQuestion?.mode === GAME_MODES.SEQUENCE
  const isLastQuestion = session.currentIndex >= total

  const submit = useCallback(
    (answer) => {
      if (lockedRef.current || !session.questions[session.currentIndex]) return
      lockedRef.current = true

      const result = submitAnswer(session, answer, timeLeft)
      setSession(result.nextSession)
      setFeedback(result.feedback)
    },
    [session, timeLeft]
  )

  useEffect(() => {
    if (feedback || session.isComplete) return undefined

    const timer = setInterval(() => {
      setTimeLeft((value) => Math.max(0, value - 1))
    }, 1000)

    return () => clearInterval(timer)
  }, [feedback, session.currentIndex, session.isComplete])

  useEffect(() => {
    if (timeLeft !== 0 || feedback || session.isComplete) return
    submit(null)
  }, [timeLeft, feedback, session.isComplete, submit])

  function handleOptionSelect(index) {
    if (feedback) return
    setSelectedIndex(index)
    submit(index)
  }

  function toggleSequenceStep(originalIndex) {
    if (feedback) return

    setSequenceOrder((order) =>
      order.includes(originalIndex)
        ? order.filter((item) => item !== originalIndex)
        : [...order, originalIndex]
    )
  }

  function handleAdvance() {
    if (isLastQuestion) {
      onComplete(session)
      return
    }

    lockedRef.current = false
    setFeedback(null)
    setSelectedIndex(null)
    setSequenceOrder([])
    setTimeLeft(SECONDS_PER_QUESTION)
  }

  function optionClass(index) {
    const classes = ['ss-option']

    if (isSequence) {
      if (sequenceOrder.includes(index)) classes.push('is-selected')
    } else if (selectedIndex === index) {
      classes.push('is-selected')
    }

    if (feedback) {
      const correct = Array.isArray(displayedQuestion.correctAnswer)
        ? false
        : displayedQuestion.correctAnswer === index
      if (correct) classes.push('is-correct')
      if (!feedback.isCorrect && selectedIndex === index) classes.push('is-wrong')
    }

    return classes.join(' ')
  }

  const correctAnswerLabel = Array.isArray(displayedQuestion?.correctAnswer)
    ? displayedQuestion.correctAnswer
        .map((optionIndex) => displayedQuestion.options[optionIndex])
        .join(' → ')
    : displayedQuestion?.options[displayedQuestion?.correctAnswer]

  return (
    <section className="ss-round">
      <div className="ss-round-topbar">
        <button type="button" className="ss-back-btn" onClick={onExit}>
          ← Exit round
        </button>
        <div className="ss-round-context">
          <span className="ss-pill">{topic}</span>
          <span className="ss-pill">{formatMode(mode)}</span>
        </div>
      </div>

      <div className="ss-round-status">
        <div>
          <p className="ss-kicker">
            Question {Math.min(session.history.length + (feedback ? 0 : 1), total)} of{' '}
            {total}
          </p>
          <div className="ss-bar" role="progressbar" aria-label="Round progress" aria-valuenow={Math.round((session.history.length / total) * 100)} aria-valuemin={0} aria-valuemax={100}>
            <span
              className="ss-bar-fill"
              style={{ width: `${(session.history.length / total) * 100}%` }}
            />
          </div>
        </div>

        <div className={`ss-timer${timeLeft <= 5 ? ' is-urgent' : ''}`} aria-live="off">
          <span aria-hidden="true">⏱</span>
          {timeLeft}s
        </div>

        <div className="ss-round-score">
          <div>
            <small>Score</small>
            <strong>{session.score.toLocaleString()} XP</strong>
          </div>
          <div>
            <small>Streak</small>
            <strong>{session.streak}</strong>
          </div>
        </div>
      </div>

      <article className="ss-card ss-question-card">
        <p className="ss-question-mode">
          {isSequence ? 'Arrange the steps' : 'Choose the best answer'}
        </p>
        <h1>{displayedQuestion?.prompt}</h1>

        {displayedQuestion?.codeSnippet && (
          <pre className="ss-code">
            <code>{displayedQuestion.codeSnippet}</code>
          </pre>
        )}

        {isSequence && (
          <div className="ss-sequence-progress">
            <p className="ss-kicker">Your order</p>
            {sequenceOrder.length === 0 ? (
              <p className="ss-muted">Select the steps below in the correct order.</p>
            ) : (
              <ol className="ss-sequence-order">
                {sequenceOrder.map((originalIndex) => (
                  <li key={originalIndex}>
                    <span>{displayedQuestion.options[originalIndex]}</span>
                    <button
                      type="button"
                      onClick={() => toggleSequenceStep(originalIndex)}
                      aria-label={`Remove ${displayedQuestion.options[originalIndex]} from the order`}
                      disabled={Boolean(feedback)}
                    >
                      ×
                    </button>
                  </li>
                ))}
              </ol>
            )}
          </div>
        )}

        <div className={`ss-options${isSequence ? ' ss-options-sequence' : ''}`}>
          {(isSequence
            ? displayedQuestion?.shuffledSequence || []
            : displayedQuestion?.options.map((text, index) => ({ text, originalIdx: index })) || []
          ).map((option) => (
            <button
              key={option.originalIdx}
              type="button"
              className={optionClass(option.originalIdx)}
              onClick={() =>
                isSequence
                  ? toggleSequenceStep(option.originalIdx)
                  : handleOptionSelect(option.originalIdx)
              }
              disabled={Boolean(feedback)}
              aria-pressed={
                isSequence
                  ? sequenceOrder.includes(option.originalIdx)
                  : selectedIndex === option.originalIdx
              }
            >
              <span className="ss-option-marker" aria-hidden="true">
                {isSequence
                  ? sequenceOrder.indexOf(option.originalIdx) >= 0
                    ? sequenceOrder.indexOf(option.originalIdx) + 1
                    : '·'
                  : String.fromCharCode(65 + option.originalIdx)}
              </span>
              <span>{option.text}</span>
            </button>
          ))}
        </div>

        {isSequence && !feedback && (
          <button
            type="button"
            className="ss-btn ss-btn-primary"
            onClick={() => submit(sequenceOrder)}
            disabled={sequenceOrder.length !== displayedQuestion?.options.length}
          >
            Submit order
          </button>
        )}

        {feedback && (
          <div
            className={`ss-feedback ${feedback.isCorrect ? 'is-correct' : 'is-wrong'}`}
            role="status"
          >
            <div className="ss-feedback-head">
              <strong>
                {feedback.isCorrect ? 'Correct!' : 'Not quite'}
                {feedback.isCorrect && feedback.pointsEarned > 0
                  ? ` +${feedback.pointsEarned} XP`
                  : ''}
              </strong>
              {feedback.isCorrect && feedback.multiplier > 1 && (
                <span className="ss-pill ss-pill-warn">
                  {feedback.multiplier}× streak bonus
                </span>
              )}
            </div>

            {!feedback.isCorrect && (
              <p className="ss-correct-answer">
                Correct answer: <strong>{correctAnswerLabel}</strong>
              </p>
            )}

            <p>{feedback.explanation}</p>

            <button type="button" className="ss-btn ss-btn-primary" onClick={handleAdvance}>
              {isLastQuestion ? 'See results' : 'Next question'}
              <span aria-hidden="true">→</span>
            </button>
          </div>
        )}
      </article>
    </section>
  )
}

export default RoundScreen
