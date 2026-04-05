# Prompt: PartyKit WebSocket Server

Create `party/index.ts` — the authoritative real-time game server.

## Architecture
- One PartyKit `Party` class = one game room (one Cloudflare Durable Object)
- Server is the single source of truth — validates all moves before applying
- Broadcasts full `GameState` on every state change (not delta patches)
- Maintains a `setInterval` turn timer (broadcasts every 5s, auto-advances at 0)
- Tracks WebSocket connection ID → player ID mapping

## Class: `LudoParty implements Party.Server`

### State:
- `state: GameState | null`
- `timerInterval` — the turn timer interval
- `connectionPlayerMap: Map<connectionId, playerId>`

### `onConnect(conn)`:
Send current `GAME_STATE` to reconnecting client immediately.

### `onClose(conn)`:
Mark player as disconnected, broadcast `PLAYER_LEFT`.

### `onMessage(message, sender)`:
Route to handler based on `msg.type`.

### Message handlers:
1. **JOIN_ROOM**: Create state if first player, assign next available color, add player, broadcast `PLAYER_JOINED` + state
2. **READY**: Start game if ≥2 players (any player can trigger), call `startGame()`, start turn timer
3. **ROLL_DICE**: Validate it's current player's roll phase, roll die, broadcast state, call `autoPassIfNoMoves()`
4. **MOVE_PIECE**: Validate, apply, check capture, check win, handle Double March, handle bonus roll on 6, advance turn
5. **USE_SUPERPOWER**: Validate ownership, special-case Blitz Roll (roll two dice → send `SUPERPOWER_ACTIVATED` with `blitzOptions`, await client choice), apply other superpowers, advance turn for "ends-turn" powers (recall, mirror_swap, time_freeze)

### Turn timer:
```
setInterval(5000ms):
  state.turnTimer -= 5
  if turnTimer <= 0: advanceTurn(), reset timer to 30s, log "Turn timed out"
  broadcastState()
```

### Auto-pass logic:
After rolling dice, if `getMovablePieces()` is empty:
- If rolled 6: grant bonus roll
- Otherwise: advance turn

## Config (`partykit.json`):
```json
{ "name": "super-ludo", "main": "party/index.ts", "compatibilityDate": "2024-09-23" }
```

Test locally with: `npx partykit dev`
