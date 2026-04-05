# Prompt: Superpower Engine

Create `party/superpowerEngine.ts` and `lib/superpowers/definitions.ts`.

## `lib/superpowers/definitions.ts`
A catalog of all 7 superpowers with: id, name, description, targetingType.

TargetingType values: "none" | "own_piece" | "enemy_piece" | "any_two_pieces" | "opponent"

| ID | Name | TargetingType |
|---|---|---|
| blitz_roll | Blitz Roll | none |
| phantom_step | Phantom Step | own_piece |
| iron_shield | Iron Shield | own_piece |
| recall | Recall | enemy_piece |
| mirror_swap | Mirror Swap | any_two_pieces |
| time_freeze | Time Freeze | opponent |
| double_march | Double March | none |

## `party/superpowerEngine.ts`

### Inventory management:
```typescript
assignStartingSuperpowers(state): GameState
// Each player gets 2 random superpowers from the catalog

awardSuperpower(state, playerId): GameState
// Add 1 random superpower to player's inventory (called when a piece finishes)
```

### Pure reducers (one per superpower):
```typescript
applyPhantomStep(state, targetPieceId, targetCell): GameState
// Move piece to targetCell (a safe cell on outer board)

applyIronShield(state, targetPieceId): GameState
// Set shieldedPieces[targetPieceId] = SHIELD_DURATION_TURNS (3)

applyRecall(state, targetPieceId): GameState
// Set piece cellIndex to ENTRY_CELLS[piece.playerId]

applyMirrorSwap(state, pieceId1, pieceId2): GameState
// Swap cellIndex values between the two pieces

applyTimeFreeze(state, targetPlayerId): GameState
// Increment frozenPlayers[targetPlayerId] by 1

applyDoubleMarch(state): GameState
// Set doubleMarchMovesLeft = 2
```

### Dispatch:
```typescript
applySuperpowerToState(state, options): GameState | null
// Consumes the superpower from inventory, routes to the right reducer
```

Note: Blitz Roll is handled separately in `party/index.ts` since it requires two dice rolls and async client interaction.
