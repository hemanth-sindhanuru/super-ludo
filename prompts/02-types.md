# Prompt: TypeScript Interfaces

Create `types/game.ts` with all TypeScript interfaces for the Super Ludo game.

## Requirements

The game is a multiplayer Ludo board game (2–4 players, 4 pieces each) with a superpower system.

### Primitive types needed:
- `PlayerId` (string, same as color: "red" | "blue" | "green" | "yellow")
- `PieceId` (string, e.g. "red-0", "blue-2")
- `SuperpowerId` (union of 7 superpower names)
- `PlayerColor` (literal union)

### Core game entities:
- `Player` (id, color, nickname, connected)
- `Piece` (id, playerId, cellIndex, finished)
  - `cellIndex`: -1 = in base, 0–51 = outer board, 52–57 = home column

### Superpowers (7 total):
1. blitz_roll — roll twice, choose
2. phantom_step — move to any safe cell
3. iron_shield — piece protected 3 turns
4. recall — teleport enemy piece to their entry
5. mirror_swap — swap any two pieces
6. time_freeze — skip opponent's turn
7. double_march — move two pieces with one roll

### GameState:
All game state in one flat object (sent as full snapshot on every action):
- roomCode, status, players, currentPlayerIndex, turnPhase, diceValue
- bonusRollsUsed (tracks consecutive 6s, max 3)
- pieces (all 16)
- superpowerInventory: Record<PlayerId, SuperpowerInstance[]>
- shieldedPieces: Record<PieceId, number> (turns remaining)
- frozenPlayers: Record<PlayerId, number> (turns remaining)
- winner, turnTimer (seconds), log (last 20 entries)
- doubleMarchMovesLeft (for Double March superpower)

### WebSocket messages:
- Client→Server: JOIN_ROOM, READY, ROLL_DICE (with optional chosenValue for Blitz Roll), MOVE_PIECE, USE_SUPERPOWER, LEAVE_ROOM
- Server→Client: GAME_STATE, PLAYER_JOINED, PLAYER_LEFT, SUPERPOWER_ACTIVATED (with optional blitzOptions), GAME_OVER, ERROR
