# SkillSprint – Backend Integration Guide

## 1. Overview

The SkillSprint backend uses Supabase for cloud database storage and LocalStorage for offline persistence.

**Technologies:**
- React
- JavaScript
- Supabase
- LocalStorage
- `@supabase/supabase-js`

## 2. Project Structure

```text
src/
├── lib/
│   └── supabase.js
│
├── services/
│   ├── playerService.js
│   ├── sessionService.js
│   └── leaderboardService.js
│
├── engine/
│   ├── gameEngine.js
│   └── schema.js
│
├── App.jsx
└── main.jsx
```

## 3. Player Services

File: `src/services/playerService.js`

### Get saved player

```javascript
import { getSavedPlayer } from './services/playerService'

const result = await getSavedPlayer()
```

Returns:

```javascript
{
  success: true,
  player: {
    id: "player-uuid",
    display_name: "Haruto"
  },
  offline: false
}
```

If no player exists:

```javascript
{
  success: true,
  player: null
}
```

### Create player

```javascript
import { createPlayer } from './services/playerService'

const result = await createPlayer("Haruto")
```

Returns:

```javascript
{
  success: true,
  player: {
    id: "player-uuid",
    display_name: "Haruto"
  },
  isExisting: false,
  offline: false
}
```

The player ID is stored locally and reused when the player returns.

## 4. Game Session Services

File: `src/services/sessionService.js`

### Save game session

```javascript
import { saveGameSession } from './services/sessionService'

const result = await saveGameSession({
  player_id: player.id,
  subject: "JavaScript",
  game_mode: "MCQ",
  total_questions: 10,
  correct_answers: 8,
  xp_earned: 80,
  duration_seconds: 120
})
```

Successful response:

```javascript
{
  success: true,
  session: { /* saved session */ },
  offline: false
}
```

If saved offline, `offline` will be `true`.

### Get player game history

```javascript
import { getPlayerSessions } from './services/sessionService'

const result = await getPlayerSessions(player.id)

if (result.success) {
  console.log(result.sessions)
}
```

Returns the player's cloud history combined with pending offline sessions when online.

When offline, returns pending sessions from LocalStorage.

### Synchronize pending sessions

```javascript
import { syncPendingSessions } from './services/sessionService'

const result = await syncPendingSessions()
```

Successful response:

```javascript
{
  success: true,
  synced: 1
}
```

Pending sessions are removed from LocalStorage only after successful synchronization.

## 5. Leaderboard Service

File: `src/services/leaderboardService.js`

```javascript
import { getLeaderboard } from './services/leaderboardService'

const result = await getLeaderboard()

if (result.success) {
  console.log(result.leaderboard)
}
```

Leaderboard fields:

- `player_id`
- `display_name`
- `total_xp`
- `games_played`
- `average_accuracy`
- `rank`

Leaderboard currently requires an internet connection.

## 6. Game Engine Integration

The game frontend should call the backend after a player completes a game.

Example:

```javascript
const result = await saveGameSession({
  player_id: player.id,
  subject: selectedSubject,
  game_mode: selectedGameMode,
  total_questions: totalQuestions,
  correct_answers: correctAnswers,
  xp_earned: xpEarned,
  duration_seconds: durationSeconds
})

if (result.success) {
  console.log("Game result saved!")
} else {
  console.error(result.error)
}
```

Important:
- `player.id` must be the actual saved player UUID.
- Question counts and XP must be integers.
- `correct_answers` cannot exceed `total_questions`.
- `duration_seconds` must be a non-negative integer.

## 7. Automatic Offline Synchronization

The application listens for browser internet connection events.

```javascript
window.addEventListener('online', handleOnline)
```

When the internet returns, pending sessions are uploaded to Supabase.

The frontend should not manually insert the same session again after calling `saveGameSession()` successfully.

## 8. Supabase Database

### players

| Column | Type |
|---|---|
| id | UUID (Primary Key) |
| display_name | TEXT |
| created_at | TIMESTAMPTZ |

### game_sessions

| Column | Type |
|---|---|
| id | UUID (Primary Key) |
| player_id | UUID |
| subject | TEXT |
| game_mode | TEXT |
| total_questions | INTEGER |
| correct_answers | INTEGER |
| xp_earned | INTEGER |
| duration_seconds | INTEGER |
| created_at | TIMESTAMPTZ |
| completed_at | TIMESTAMPTZ |

### leaderboard

A database view that calculates:
- Total XP
- Games played
- Average accuracy
- Player ranking

## 9. Environment Configuration

The project root must contain a `.env` file:

```env
VITE_SUPABASE_URL=your_supabase_project_url
VITE_SUPABASE_ANON_KEY=your_supabase_publishable_key
```

Never commit `.env` or expose a Supabase secret/service-role key in frontend code.

## 10. Important Integration Notes

1. Import backend functions from the service files instead of writing Supabase queries directly inside UI components.
2. Use the same player UUID throughout the application.
3. Save a session after a game is completed.
4. Use `getPlayerSessions()` to retrieve player history.
5. Use `getLeaderboard()` to retrieve rankings.
6. Do not generate a new player ID every time the application refreshes.
7. Do not duplicate session-saving operations.

## 11. Current Limitations

- Leaderboard retrieval requires internet access.
- Previously synchronized game history is not cached locally for offline viewing.
- Pending offline sessions are stored in browser LocalStorage.
- Supabase RLS policies currently use permissive demo permissions and must be secured before production deployment.

---

**Backend Owner:** Vamsi  
**Git Branch:** `backend-db`  
**Backend Status:** Implemented and tested independently.