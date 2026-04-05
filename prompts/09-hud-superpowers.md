# Prompt: HUD + Superpowers UI

Build the in-game HUD components and superpower interaction flow.

## `components/hud/TurnIndicator.tsx`
- Shows whose turn it is (colored name)
- Countdown bar (green → yellow → red as timer decreases)
- Current turn phase label ("Roll", "Move", "Targeting")

## `components/hud/GameLog.tsx`
- Scrollable list of last 8 log entries
- Color-coded by type: move (white), capture (red), superpower (purple), system (indigo)
- Newest entries at top

## `components/hud/SuperpowerBar.tsx`
- Shows current player's superpower inventory as clickable cards
- Each card: emoji icon + name
- Active (being targeted): highlighted purple with scale effect
- Disabled when not your turn
- Shows "Click a target..." prompt when in targeting mode

## `hooks/useSuperpower.ts`
Manages the targeting flow:
1. `activateSuperpower(instanceKey, superpowerId)`:
   - If targeting type is "none": send USE_SUPERPOWER immediately
   - Otherwise: enter targeting mode (store activatingSuperpower in Zustand)
2. `handlePieceClick(pieceId, ownerId)`:
   - If not in targeting mode: return false
   - For own_piece: validate ownerId matches myPlayerId, send USE_SUPERPOWER
   - For enemy_piece: validate ownerId !== myPlayerId, send USE_SUPERPOWER
   - For any_two_pieces: first click stores selectedPieceId, second click sends with both IDs
3. `handlePlayerClick(targetPlayerId)`:
   - For "opponent" targeting type (time_freeze)

## `hooks/useDice.ts`
- `startRollAnimation(finalValue)`: shows random numbers for 10 ticks (60ms each), lands on finalValue
- `isRolling`, `displayValue` state

## `components/board/GameRoom.tsx`
Main game layout combining all HUD components:
- Board on the left (or top on mobile)
- Sidebar: room code, TurnIndicator, dice display + Roll button, players list, SuperpowerBar, GameLog
- Blitz Roll overlay: when blitzOptions received, show both values as big buttons to choose from
- Game over screen: winner announcement, Play Again button
