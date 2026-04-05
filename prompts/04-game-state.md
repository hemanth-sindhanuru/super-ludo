# Prompt: Game State Reducer

Create `party/gameState.ts` with the GameState factory and helper functions.

## Functions needed:

```typescript
createInitialState(roomCode, players): GameState
// Creates initial state with all 16 pieces in base (cellIndex = -1), status "waiting"

startGame(state): GameState
// Transitions to "in_progress", calls assignStartingSuperpowers() from superpowerEngine

addLogEntry(state, message, type): GameState
// Appends to log, keeps last 20 entries

addPlayer(state, player): GameState
// Adds new player or reconnects (marks connected = true) if ID already exists

markPlayerDisconnected(state, playerId): GameState
// Sets player.connected = false
```

Each player gets 4 pieces with IDs like "red-0", "red-1", "red-2", "red-3".
Players are ordered by their color (red, blue, green, yellow).
