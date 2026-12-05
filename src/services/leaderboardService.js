
import { supabase } from '../lib/supabase'

export async function getLeaderboard() {
  try {
    const { data, error } = await supabase
      .from('leaderboard')
      .select('*')
      .order('rank', { ascending: true })

    if (error) {
      throw error
    }

    return {
      success: true,
      leaderboard: data
    }
  } catch (error) {
    console.error('Leaderboard fetching failed:', error.message)

    return {
      success: false,
      error: error.message
    }
  }
}
