# Prompt: Core Ludo Engine

Create `party/ludoEngine.ts` — the pure Ludo rules engine. No I/O, no side effects, only functions that take state and return values.

## File: `lib/ludo/constants.ts`
First ensure this exists with:
- `OUTER_CELLS = 52`, `HOME_COLUMN_LENGTH = 6`, `IN_BASE = -1`
- `ENTRY_CELLS` per color (red:0, blue:13, green:26, yellow:39)
- `ALL_SAFE_CELLS` Set — the 8 starred cells + each color's entry cell
- `MAX_BONUS_ROLLS = 3`, `TURN_TIMER_SECONDS = 30`

## File: `lib/ludo/paths.ts`
- `getPath(color)` — returns a 58-element array: [0..51 outer cells for this color's clockwise path] + [52..57 home column]
- `PATHS` — pre-computed paths for all 4 colors
- `stepsAlong(color, cellIndex)` — how many steps along the path

## File: `party/ludoEngine.ts`

### Functions to implement:

```typescript
// Position calculation
calculateNewPosition(piece, diceValue): number | null
// Returns new cellIndex, or null if move is invalid (overshoots, or not a 6 from base)

canMove(piece, diceValue): boolean

getMovablePieces(state): Piece[]
// Returns all pieces the current player can legally move

// Move validation
validateMove(state, pieceId): { valid: boolean; reason?: string }
// Checks: game in progress, move phase, dice exists, piece belongs to current player, not finished, valid destination

// Move application (assumes validation passed)
applyMove(state, pieceId): { newState, capturedPieceId, pieceFinished }
// Moves the piece, checks capture (shielded pieces cannot be captured), marks finished if at cell 57

// Win detection
checkWin(state, playerId): boolean

// Turn advancement
shouldGrantBonusRoll(state): boolean  // rolled 6 AND bonusRollsUsed < 2
advanceTurn(state): GameState
// Increments currentPlayerIndex, ticks down shield/freeze counters, skips frozen players
```

## Ludo rules:
- Roll 6 to exit base (new position = ENTRY_CELLS[color])
- Roll 6 grants bonus roll (up to 3 consecutive 6s, then turn passes)
- Landing on opponent on non-safe cell = capture (send to base)
- Shielded pieces cannot be captured
- Home column cells (52–57) and safe cells: no capture possible
- Overshooting home column = invalid (must land exactly on cell 57)
- Piece at cell 57 → finished = true, earns player a superpower
