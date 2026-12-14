
import { supabase } from '../lib/supabase'

const PLAYER_STORAGE_KEY = 'skillsprint_player_id'
const PLAYER_DATA_KEY = 'skillsprint_player'

// Save player details locally
function savePlayerLocally(player) {
  localStorage.setItem(PLAYER_STORAGE_KEY, player.id)
  localStorage.setItem(PLAYER_DATA_KEY, JSON.stringify(player))
}

// Retrieve saved player
export async function getSavedPlayer() {
  const savedId = localStorage.getItem(PLAYER_STORAGE_KEY)
  const cachedPlayer = localStorage.getItem(PLAYER_DATA_KEY)

  if (!savedId) {
    return { success: true, player: null }
  }

  const localPlayer = cachedPlayer
    ? JSON.parse(cachedPlayer)
    : null

  try {
    const { data, error } = await supabase
      .from('players')
      .select('*')
      .eq('id', savedId)
      .maybeSingle()

    if (error) throw error

    if (data) {
      savePlayerLocally(data)
      return { success: true, player: data, offline: false }
    }

    // Player exists locally but not yet in Supabase
    if (localPlayer) {
      const { data: syncedPlayer, error: syncError } = await supabase
        .from('players')
        .upsert({
          id: localPlayer.id,
          display_name: localPlayer.display_name
        })
        .select()
        .single()

      if (syncError) throw syncError

      savePlayerLocally(syncedPlayer)

      return { success: true, player: syncedPlayer, offline: false }
    }

    localStorage.removeItem(PLAYER_STORAGE_KEY)
    return { success: true, player: null }

  } catch (error) {
    console.warn('Using locally saved player:', error.message)

    if (localPlayer) {
      return { success: true, player: localPlayer, offline: true }
    }

    return { success: false, error: error.message }
  }
}

// Create a new player
export async function createPlayer(displayName) {
  try {
    const name = displayName.trim()

    if (!name) {
      return { success: false, error: 'Name is required' }
    }

    const savedPlayer = await getSavedPlayer()

    if (!savedPlayer.success) {
      return savedPlayer
    }

    if (savedPlayer.player) {
      if (
        savedPlayer.player.display_name === 'Guest Sprinter' &&
        name !== 'Guest Sprinter'
      ) {
        const updated = await updatePlayerName(savedPlayer.player.id, name)
        return {
          ...updated,
          isExisting: true
        }
      }

      return {
        success: true,
        player: savedPlayer.player,
        isExisting: true,
        offline: savedPlayer.offline || false
      }
    }

    const newPlayer = {
      id: crypto.randomUUID(),
      display_name: name,
      created_at: new Date().toISOString()
    }

    try {
      const { data, error } = await supabase
        .from('players')
        .insert([newPlayer])
        .select()
        .single()

      if (error) throw error

      savePlayerLocally(data)

      return {
        success: true,
        player: data,
        isExisting: false,
        offline: false
      }

    } catch (error) {
      console.warn('Supabase unavailable. Creating player locally:', error.message)

      savePlayerLocally(newPlayer)

      return {
        success: true,
        player: newPlayer,
        isExisting: false,
        offline: true
      }
    }

  } catch (error) {
    return {
      success: false,
      error: error.message
    }
  }
}

// Update a player's display name
export async function updatePlayerName(playerId, newName) {
  try {
    const name = (newName ?? '').trim()

    if (!playerId) {
      return { success: false, error: 'Player ID is required' }
    }

    if (!name) {
      return { success: false, error: 'Name is required' }
    }

    try {
      const { data, error } = await supabase
        .from('players')
        .update({ display_name: name })
        .eq('id', playerId)
        .select()
        .single()

      if (error) throw error

      savePlayerLocally(data)

      return {
        success: true,
        player: data,
        offline: false
      }
    } catch (error) {
      console.warn('Supabase unavailable. Updating player locally:', error.message)

      const cachedRaw = localStorage.getItem(PLAYER_DATA_KEY)
      const cachedPlayer = cachedRaw ? JSON.parse(cachedRaw) : null
      const updatedPlayer =
        cachedPlayer && cachedPlayer.id === playerId
          ? { ...cachedPlayer, display_name: name }
          : { id: playerId, display_name: name }

      savePlayerLocally(updatedPlayer)

      return {
        success: true,
        player: updatedPlayer,
        offline: true
      }
    }
  } catch (error) {
    return {
      success: false,
      error: error.message
    }
  }
}
