import { GAME_MODES, TOPICS } from '../engine/schema.js'

const STORAGE_KEY = 'skillsprint_quiz_history'
const STORAGE_VERSION = 1
const MAX_ATTEMPTS = 50
const VALID_MODES = Object.values(GAME_MODES)

function getStorage() {
    try {
        return globalThis.localStorage || null
    } catch {
        return null
    }
}

export function isValidQuizAttempt(attempt) {
    return Boolean(
        attempt &&
        typeof attempt === 'object' &&
        typeof attempt.id === 'string' &&
        attempt.id.length > 0 &&
        attempt.id.length <= 160 &&
        TOPICS.includes(attempt.topic) &&
        VALID_MODES.includes(attempt.mode) &&
        Number.isFinite(attempt.completedAt) &&
        attempt.completedAt > 0 &&
        Number.isInteger(attempt.totalQuestions) &&
        attempt.totalQuestions > 0 &&
        (attempt.questionIds === undefined ||
            (Array.isArray(attempt.questionIds) &&
                attempt.questionIds.length === attempt.totalQuestions &&
                attempt.questionIds.every((questionId) =>
                    typeof questionId === 'string' && questionId.length > 0
                ) &&
                new Set(attempt.questionIds).size === attempt.questionIds.length)) &&
        Number.isInteger(attempt.correctCount) &&
        attempt.correctCount >= 0 &&
        attempt.correctCount <= attempt.totalQuestions &&
        Number.isInteger(attempt.accuracy) &&
        attempt.accuracy === Math.round((attempt.correctCount / attempt.totalQuestions) * 100) &&
        Number.isInteger(attempt.totalXP) &&
        attempt.totalXP >= 0 &&
        Number.isInteger(attempt.maxStreak) &&
        attempt.maxStreak >= 0 &&
        attempt.maxStreak <= attempt.totalQuestions &&
        Number.isInteger(attempt.durationSeconds) &&
        attempt.durationSeconds >= 0
    )
}

function sortAttempts(attempts) {
    return [...attempts]
        .sort((first, second) => second.completedAt - first.completedAt)
        .slice(0, MAX_ATTEMPTS)
}

function removeInvalidHistory(storage, warning) {
    storage.removeItem(STORAGE_KEY)
    return { attempts: [], warning }
}

function readHistory(storage) {
    const serialized = storage.getItem(STORAGE_KEY)
    if (!serialized) return { attempts: [], warning: null }

    let envelope
    try {
        envelope = JSON.parse(serialized)
    } catch {
        return removeInvalidHistory(storage, 'Saved quiz history was unreadable and has been cleared.')
    }

    if (!envelope || envelope.version !== STORAGE_VERSION || !Array.isArray(envelope.attempts)) {
        return removeInvalidHistory(storage, 'Saved quiz history used an unsupported format and has been cleared.')
    }

    const validAttempts = envelope.attempts.filter(isValidQuizAttempt)
    const attempts = sortAttempts(validAttempts)
    const warning = validAttempts.length === envelope.attempts.length
        ? null
        : 'Some invalid quiz history entries were removed.'

    if (attempts.length !== envelope.attempts.length) {
        storage.setItem(STORAGE_KEY, JSON.stringify({ version: STORAGE_VERSION, attempts }))
    }

    return { attempts, warning }
}

export function loadQuizHistory() {
    const storage = getStorage()
    if (!storage) {
        return {
            attempts: [],
            warning: 'Local storage is unavailable. Quiz history cannot be saved on this device.'
        }
    }

    try {
        return readHistory(storage)
    } catch (error) {
        return { attempts: [], warning: `Could not read quiz history: ${error.message}` }
    }
}

export function saveQuizAttempt(attempt) {
    if (!isValidQuizAttempt(attempt)) {
        return { success: false, error: 'Cannot save an invalid quiz attempt.' }
    }

    const storage = getStorage()
    if (!storage) {
        return {
            success: false,
            error: 'Local storage is unavailable. Quiz history cannot be saved on this device.'
        }
    }

    const savedHistory = loadQuizHistory()
    if (savedHistory.warning?.startsWith('Could not read quiz history:')) {
        return { success: false, error: savedHistory.warning }
    }

    const attempts = sortAttempts([
        attempt,
        ...savedHistory.attempts.filter((savedAttempt) => savedAttempt.id !== attempt.id),
    ])

    try {
        storage.setItem(STORAGE_KEY, JSON.stringify({ version: STORAGE_VERSION, attempts }))
        return { success: true, attempts, warning: savedHistory.warning }
    } catch (error) {
        return { success: false, error: `Could not save quiz history: ${error.message}` }
    }
}

export function clearQuizHistory() {
    const storage = getStorage()
    if (!storage) {
        return {
            success: false,
            error: 'Local storage is unavailable. Quiz history cannot be cleared on this device.'
        }
    }

    try {
        storage.removeItem(STORAGE_KEY)
        return { success: true }
    } catch (error) {
        return { success: false, error: `Could not clear quiz history: ${error.message}` }
    }
}

export const quizHistoryStorageKey = STORAGE_KEY
