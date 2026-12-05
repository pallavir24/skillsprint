
import { supabase } from '../lib/supabase'

const SESSION_STORAGE_KEY = 'skillsprint_pending_sessions'

// Get pending offline sessions
function getPendingSessions() {
  return JSON.parse(
    localStorage.getItem(SESSION_STORAGE_KEY) || '[]'
  )
}

// Save pending sessions locally
function savePendingSessions(sessions) {
  localStorage.setItem(
    SESSION_STORAGE_KEY,
    JSON.stringify(sessions)
  )
}

// Check whether an error is likely caused by network failure
function isNetworkError(error) {
  return (
    navigator.onLine === false ||
    error instanceof TypeError ||
    error.name === 'AbortError'
  )
}

// Save a session to LocalStorage
function saveOfflineSession(session) {
  const pendingSessions = getPendingSessions()

  pendingSessions.push(session)

  savePendingSessions(pendingSessions)

  return {
    success: true,
    session,
    offline: true
  }
}

// Save a completed game session
export async function saveGameSession(session) {
  const {
    player_id,
    subject,
    game_mode,
    total_questions,
    correct_answers,
    xp_earned,
    duration_seconds
  } = session

  // Validate session data
  if (!player_id || !subject || !game_mode) {
    return {
      success: false,
      error: 'Missing player, subject or game mode'
    }
  }

  if (
    !Number.isInteger(total_questions) ||
    !Number.isInteger(correct_answers) ||
    total_questions <= 0 ||
    correct_answers < 0 ||
    correct_answers > total_questions
  ) {
    return {
      success: false,
      error: 'Invalid question or answer count'
    }
  }

  if (!Number.isInteger(xp_earned) || xp_earned < 0) {
    return {
      success: false,
      error: 'Invalid XP value'
    }
  }

  if (
    !Number.isInteger(duration_seconds) ||
    duration_seconds < 0
  ) {
    return {
      success: false,
      error: 'Invalid game duration'
    }
  }

  // Create the session only once
  const completedAt = new Date().toISOString()

  const newSession = {
    id: crypto.randomUUID(),
    ...session,
    created_at: completedAt,
    completed_at: completedAt
  }

  // If already offline, save locally
  if (!navigator.onLine) {
    try {
      return saveOfflineSession(newSession)
    } catch (error) {
      return {
        success: false,
        error: error.message
      }
    }
  }

  // Try saving to Supabase
  try {
    const { data, error } = await supabase
      .from('game_sessions')
      .insert([newSession])
      .select()
      .single()

    if (error) throw error

    return {
      success: true,
      session: data,
      offline: false
    }

  } catch (error) {
    console.error('Session saving failed:', error.message)

    // Only network failures should trigger offline fallback
    if (!isNetworkError(error)) {
      return {
        success: false,
        error: error.message
      }
    }

    try {
      return saveOfflineSession(newSession)
    } catch (storageError) {
      return {
        success: false,
        error: storageError.message
      }
    }
  }
}

// Get a player's game history
export async function getPlayerSessions(playerId) {
  try {
    if (!playerId) {
      throw new Error('Player ID is required')
    }

    // Get sessions from Supabase
    const { data, error } = await supabase
      .from('game_sessions')
      .select('*')
      .eq('player_id', playerId)
      .order('completed_at', { ascending: false })

    if (error) throw error

    // Get pending offline sessions
    const pendingSessions = getPendingSessions()

    const playerPendingSessions = pendingSessions.filter(
      session => session.player_id === playerId
    )

    // Combine online and offline sessions
    const allSessions = [
      ...data,
      ...playerPendingSessions
    ]

    // Sort by completion time
    allSessions.sort(
      (a, b) =>
        new Date(b.completed_at) - new Date(a.completed_at)
    )

    return {
      success: true,
      sessions: allSessions
    }

  }catch (error) {
  console.warn('Could not fetch online history:', error.message)

  // Show locally saved sessions when offline
  const pendingSessions = getPendingSessions()

  const playerPendingSessions = pendingSessions.filter(
    session => session.player_id === playerId
  )

  return {
    success: true,
    sessions: playerPendingSessions,
    offline: true
  }
}
}
// Synchronize pending offline sessions
export async function syncPendingSessions() {
  try {
    const pendingSessions = getPendingSessions()

    if (pendingSessions.length === 0) {
      return {
        success: true,
        synced: 0
      }
    }

    const { error } = await supabase
      .from('game_sessions')
      .upsert(pendingSessions, { onConflict: 'id' })

    if (error) throw error

    // Clear only after successful synchronization
    savePendingSessions([])

    return {
      success: true,
      synced: pendingSessions.length
    }

  } catch (error) {
    console.error(
      'Session synchronization failed:',
      error.message
    )

    return {
      success: false,
      error: error.message
    }
  }
}
