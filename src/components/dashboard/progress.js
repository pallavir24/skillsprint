import { GAME_MODES } from '../../engine/schema.js'
import { BADGE_CATALOG } from './badges.js'

const STORE_KEY = 'skillsprint_dashboard_progress'

const EMPTY_STORE = {
  earnedBadges: {},
  lastRoundBadges: [],
  lastNewBadges: [],
  currentStreak: 0,
  bestStreak: 0,
  lastPlayedAt: null
}

const TOPIC_META = {
  Python: {
    description: 'Core language behaviour, data structures and debugging habits.',
    icon: '🐍',
    tone: 'python'
  },
  'Data Science': {
    description: 'Pipelines, pandas workflows and model evaluation pitfalls.',
    icon: '📊',
    tone: 'data'
  },
  'Web Dev': {
    description: 'HTML, CSS, JavaScript quirks and browser fundamentals.',
    icon: '🌐',
    tone: 'web'
  },
  'SQL & Logic': {
    description: 'Query semantics, joins and algorithmic reasoning.',
    icon: '🗄️',
    tone: 'sql'
  }
}

export const MODE_META = {
  [GAME_MODES.SPRINT]: {
    label: 'Concept Sprint',
    shortLabel: 'Sprint',
    description: 'Rapid-fire concept questions against the clock.'
  },
  [GAME_MODES.BUG]: {
    label: 'Spot the Bug',
    shortLabel: 'Bug hunt',
    description: 'Find the faulty line or logic flaw in a snippet.'
  },
  [GAME_MODES.SEQUENCE]: {
    label: 'Logic Builder',
    shortLabel: 'Sequence',
    description: 'Arrange scrambled steps into the right order.'
  }
}

export function formatMode(mode) {
  if (mode === 'All') return 'All modes'
  return MODE_META[mode]?.label || mode
}

/**
 * Build the topic options from the existing question bank instead of
 * hardcoding them, so new content shows up automatically.
 */
export function buildTopics(questions) {
  const topicMap = new Map()

  for (const question of questions) {
    if (!topicMap.has(question.topic)) {
      topicMap.set(question.topic, {
        name: question.topic,
        description:
          TOPIC_META[question.topic]?.description ||
          'Challenge your knowledge with this topic bank.',
        icon: TOPIC_META[question.topic]?.icon || '📘',
        tone: TOPIC_META[question.topic]?.tone || 'default',
        questionCount: 0,
        modes: new Set(),
        modeCounts: {}
      })
    }

    const entry = topicMap.get(question.topic)
    entry.questionCount += 1
    entry.modes.add(question.mode)
    entry.modeCounts[question.mode] = (entry.modeCounts[question.mode] || 0) + 1
  }

  return Array.from(topicMap.values()).map((topic) => ({
    ...topic,
    modes: Array.from(topic.modes)
  }))
}

export function buildModeOptions(topic) {
  const available = new Set(topic ? topic.modes : Object.values(GAME_MODES))

  return [
    { value: 'All', label: 'All modes' },
    ...Object.values(GAME_MODES)
      .filter((mode) => available.has(mode))
      .map((mode) => ({ value: mode, label: MODE_META[mode]?.shortLabel || mode }))
  ]
}

function readStore() {
  try {
    const raw = localStorage.getItem(STORE_KEY)
    if (!raw) return { ...EMPTY_STORE }

    const parsed = JSON.parse(raw)
    return {
      ...EMPTY_STORE,
      ...parsed,
      earnedBadges: parsed.earnedBadges || {},
      lastRoundBadges: Array.isArray(parsed.lastRoundBadges)
        ? parsed.lastRoundBadges
        : [],
      lastNewBadges: Array.isArray(parsed.lastNewBadges)
        ? parsed.lastNewBadges
        : []
    }
  } catch {
    return { ...EMPTY_STORE }
  }
}

/**
 * Persist the local, presentation-side parts of a finished round that the
 * backend does not store: earned badge IDs, last/current streak and the
 * badges earned in the latest round. XP totals still come from saved
 * sessions; no XP or badge logic is recalculated here.
 */
export function recordRound(report) {
  const store = readStore()
  const earnedAt = new Date().toISOString()
  const newlyEarned = []

  for (const badge of report.badges || []) {
    if (!store.earnedBadges[badge.id]) {
      store.earnedBadges[badge.id] = earnedAt
      newlyEarned.push(badge.id)
    }
  }

  store.lastRoundBadges = (report.badges || []).map((badge) => badge.id)
  store.lastNewBadges = newlyEarned
  store.currentStreak = report.maxStreak || 0
  store.bestStreak = Math.max(store.bestStreak || 0, report.maxStreak || 0)
  store.lastPlayedAt = earnedAt

  try {
    localStorage.setItem(STORE_KEY, JSON.stringify(store))
  } catch {
    // A full or blocked LocalStorage should not break the results screen.
  }

  return { store, newlyEarned }
}

export function summarizeSessions(sessions) {
  const summary = {
    totalXP: 0,
    gamesPlayed: 0,
    correctAnswers: 0,
    totalQuestions: 0,
    accuracy: 0
  }

  for (const session of sessions || []) {
    const total = Number(session.total_questions) || 0
    const correct = Number(session.correct_answers) || 0

    summary.totalXP += Number(session.xp_earned) || 0
    summary.gamesPlayed += 1
    summary.totalQuestions += total
    summary.correctAnswers += correct
  }

  summary.accuracy = summary.totalQuestions
    ? Math.round((summary.correctAnswers / summary.totalQuestions) * 100)
    : 0

  return summary
}

/**
 * Level is a dashboard presentation of accumulated XP. The current engine
 * exposes XP and streak maths but no persistent level API, so this maps
 * total saved XP onto levels without touching any engine calculation.
 */
export const XP_PER_LEVEL = 1000

export function levelFromXP(totalXP) {
  const safeXP = Math.max(0, Number(totalXP) || 0)
  const level = Math.floor(safeXP / XP_PER_LEVEL) + 1
  const xpIntoLevel = safeXP % XP_PER_LEVEL

  return {
    level,
    xpIntoLevel,
    levelSize: XP_PER_LEVEL,
    xpToNextLevel: XP_PER_LEVEL - xpIntoLevel,
    progressPercent: Math.round((xpIntoLevel / XP_PER_LEVEL) * 100)
  }
}

export function nextStreakMilestone(streak) {
  const safeStreak = Math.max(0, Number(streak) || 0)
  if (safeStreak >= 5) return { target: 5, multiplier: '2×', remaining: 0 }
  if (safeStreak >= 3) {
    return { target: 5, multiplier: '2×', remaining: 5 - safeStreak }
  }
  return { target: 3, multiplier: '1.5×', remaining: 3 - safeStreak }
}

export function buildDashboardProgress(sessions, storeOverride) {
  const store = storeOverride || readStore()
  const summary = summarizeSessions(sessions)
  const level = levelFromXP(summary.totalXP)
  const earnedIds = Object.keys(store.earnedBadges || {})
  const milestone = nextStreakMilestone(store.currentStreak)

  const earnedBadges = BADGE_CATALOG.filter((badge) =>
    earnedIds.includes(badge.id)
  )
  const lockedBadges = BADGE_CATALOG.filter(
    (badge) => !earnedIds.includes(badge.id)
  )

  return {
    ...summary,
    ...level,
    currentStreak: store.currentStreak || 0,
    bestStreak: store.bestStreak || 0,
    milestone,
    earnedBadges,
    lockedBadges,
    lastRoundBadges: store.lastRoundBadges || [],
    lastNewBadges: store.lastNewBadges || []
  }
}
