import { GAME_MODES, TOPICS, validateQuestion } from '../engine/schema.js'

const STORAGE_KEY = 'skillsprint_active_game'
const STORAGE_VERSION = 1
const ROUND_SECONDS = 30
const VALID_MODES = Object.values(GAME_MODES)

function getStorage() {
    try {
        return globalThis.localStorage || null
    } catch {
        return null
    }
}

function validPreferences(preferences) {
    return Boolean(
        preferences &&
        TOPICS.includes(preferences.topic) &&
        VALID_MODES.includes(preferences.mode)
    )
}

function validHistory(history, questions, currentIndex) {
    return Array.isArray(history) &&
        history.length === currentIndex &&
        history.every((record, index) =>
            record &&
            record.questionId === questions[index].id &&
            typeof record.isCorrect === 'boolean' &&
            Number.isFinite(record.pointsEarned) &&
            record.pointsEarned >= 0 &&
            Number.isFinite(record.timeLeftSeconds) &&
            record.timeLeftSeconds >= 0
        )
}

function validSequence(sequence, question) {
    if (!Array.isArray(sequence) || sequence.length !== question.options.length) return false

    const indexes = sequence.map((item) => item?.originalIdx)
    return indexes.every((index) =>
        Number.isInteger(index) && index >= 0 && index < question.options.length
    ) && new Set(indexes).size === question.options.length &&
        sequence.every((item) => item.text === question.options[item.originalIdx])
}

function validFeedback(feedback, previousQuestion) {
    if (!feedback || typeof feedback.isCorrect !== 'boolean') return false

    const answerMatches = JSON.stringify(feedback.correctAnswer) ===
        JSON.stringify(previousQuestion.correctAnswer)

    return answerMatches &&
        Number.isFinite(feedback.pointsEarned) &&
        feedback.pointsEarned >= 0 &&
        typeof feedback.explanation === 'string'
}

export function isValidGameProgress(progress) {
    if (!progress || typeof progress !== 'object' || progress.started !== true) return false
    if (!validPreferences(progress)) return false

    const { session, selected, sequence, feedback, submitted, timerDeadlineAt } = progress
    if (!session || !Array.isArray(session.questions) || !session.questions.length) return false
    if (!session.questions.every((question) =>
        validateQuestion(question) &&
        question.mode === progress.mode &&
        (question.topic === progress.topic ||
            (progress.topic === 'Web Development' && question.topic === 'Web Dev'))
    )) return false
    if (!Number.isInteger(session.currentIndex) ||
        session.currentIndex < 0 ||
        session.currentIndex >= session.questions.length ||
        session.isComplete !== false) return false
    if (!Number.isFinite(session.score) || session.score < 0 ||
        !Number.isInteger(session.streak) || session.streak < 0 ||
        !Number.isInteger(session.maxStreak) || session.maxStreak < session.streak) return false
    if (!validHistory(session.history, session.questions, session.currentIndex)) return false
    if (typeof submitted !== 'boolean') return false
    if (feedback !== null &&
        (!submitted ||
            session.currentIndex === 0 ||
            !validFeedback(feedback, session.questions[session.currentIndex - 1]))) return false
    if (submitted && feedback === null) return false

    const interactionQuestion = submitted && feedback !== null
        ? session.questions[session.currentIndex - 1]
        : session.questions[session.currentIndex]
    if (selected !== null &&
        (!Number.isInteger(selected) ||
            selected < 0 ||
            selected >= interactionQuestion.options.length)) return false
    if (!Array.isArray(sequence)) return false
    if (interactionQuestion.mode === GAME_MODES.SEQUENCE) {
        if (!validSequence(sequence, interactionQuestion)) return false
    } else if (sequence.length) {
        return false
    }
    if (timerDeadlineAt !== null && !Number.isFinite(timerDeadlineAt)) return false

    return true
}

function readEnvelope(storage) {
    const serialized = storage.getItem(STORAGE_KEY)
    if (!serialized) return { preferences: null, activeGame: null }

    let envelope
    try {
        envelope = JSON.parse(serialized)
    } catch {
        storage.removeItem(STORAGE_KEY)
        return {
            preferences: null,
            activeGame: null,
            warning: 'Saved progress was unreadable and has been cleared.'
        }
    }

    if (!envelope || envelope.version !== STORAGE_VERSION) {
        storage.removeItem(STORAGE_KEY)
        return {
            preferences: null,
            activeGame: null,
            warning: 'Saved progress used an older format and has been cleared.'
        }
    }

    const preferences = validPreferences(envelope.preferences)
        ? envelope.preferences
        : null
    const activeGame = isValidGameProgress(envelope.activeGame)
        ? envelope.activeGame
        : null

    if (envelope.activeGame && !activeGame) {
        storage.setItem(STORAGE_KEY, JSON.stringify({
            version: STORAGE_VERSION,
            preferences,
            activeGame: null
        }))
        return {
            preferences,
            activeGame,
            warning: 'Saved progress was invalid and has been cleared.'
        }
    }

    const remainingSeconds = activeGame
        ? activeGame.timerDeadlineAt === null
            ? ROUND_SECONDS
            : Math.max(0, Math.ceil((activeGame.timerDeadlineAt - Date.now()) / 1000))
        : null

    return { preferences, activeGame, remainingSeconds }
}

function withoutSavedAt(progress) {
    if (!progress) return null
    const snapshot = { ...progress }
    delete snapshot.savedAt
    return snapshot
}

export function loadGameProgress() {
    const storage = getStorage()
    if (!storage) {
        return {
            preferences: null,
            activeGame: null,
            remainingSeconds: null,
            warning: 'Local storage is unavailable. Progress cannot be saved on this device.'
        }
    }

    try {
        return readEnvelope(storage)
    } catch (error) {
        return {
            preferences: null,
            activeGame: null,
            warning: `Could not read saved progress: ${error.message}`
        }
    }
}

function writeEnvelope(preferences, activeGame) {
    const storage = getStorage()
    if (!storage) {
        return {
            success: false,
            error: 'Local storage is unavailable. Progress cannot be saved on this device.'
        }
    }

    try {
        const existing = readEnvelope(storage)
        const nextActiveGame = activeGame
            ? { ...activeGame, savedAt: Date.now() }
            : null
        const unchanged = JSON.stringify(existing.preferences) === JSON.stringify(preferences) &&
            JSON.stringify(withoutSavedAt(existing.activeGame)) ===
            JSON.stringify(withoutSavedAt(activeGame))

        if (unchanged) return { success: true }

        storage.setItem(STORAGE_KEY, JSON.stringify({
            version: STORAGE_VERSION,
            preferences,
            activeGame: nextActiveGame
        }))
        return { success: true }
    } catch (error) {
        return {
            success: false,
            error: `Could not save progress: ${error.message}`
        }
    }
}

export function saveGamePreferences(preferences) {
    if (!validPreferences(preferences)) {
        return { success: false, error: 'Cannot save an invalid subject or game mode.' }
    }

    const stored = loadGameProgress()
    return writeEnvelope(preferences, stored.activeGame)
}

export function saveGameProgress(progress) {
    if (!isValidGameProgress(progress)) {
        return { success: false, error: 'Cannot save invalid game progress.' }
    }

    return writeEnvelope({ topic: progress.topic, mode: progress.mode }, progress)
}

export function clearActiveGame() {
    const stored = loadGameProgress()
    return writeEnvelope(stored.preferences, null)
}

export const gameProgressStorageKey = STORAGE_KEY
