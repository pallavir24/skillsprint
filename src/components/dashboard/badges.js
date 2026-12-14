/**
 * Presentation metadata for the badge IDs produced by the game engine
 * (`generateMasteryReport`). This file does not award badges; it only
 * describes the badges the engine already grants.
 */
export const BADGE_CATALOG = [
  {
    id: 'flawless',
    label: 'Flawless Run',
    description: 'Finish a round with 100% accuracy.',
    icon: '🏆',
    tone: 'gold'
  },
  {
    id: 'unstoppable',
    label: 'Unstoppable',
    description: 'Build a 5-answer streak in a single round.',
    icon: '🔥',
    tone: 'red'
  },
  {
    id: 'hot_streak',
    label: 'Hot Streak',
    description: 'Build a 3-answer streak in a single round.',
    icon: '⚡',
    tone: 'amber'
  },
  {
    id: 'speed_demon',
    label: 'Speed Demon',
    description: 'Answer 3+ correctly with an average of 10 seconds to spare.',
    icon: '🚀',
    tone: 'blue'
  }
]

export function getBadgeMeta(id) {
  return BADGE_CATALOG.find((badge) => badge.id === id) || null
}
