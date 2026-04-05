/**
 * Pure Ludo rules engine — no I/O, no side effects.
 * All functions take state and return new state or derived values.
 */

import type { GameState, Piece, PieceId, PlayerId } from "../types/game";
import type { PlayerColor } from "../types/game";
import {
  IN_BASE,
  OUTER_CELLS,
  ALL_SAFE_CELLS,
  ENTRY_CELLS,
  HOME_COLUMN_LENGTH,
} from "../lib/ludo/constants";
import { PATHS, stepsAlong } from "../lib/ludo/paths";

// ─────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────

export function getPiece(state: GameState, pieceId: PieceId): Piece | undefined {
  return state.pieces.find((p) => p.id === pieceId);
}

export function getPiecesForPlayer(state: GameState, playerId: PlayerId): Piece[] {
  return state.pieces.filter((p) => p.playerId === playerId);
}

export function getCurrentPlayer(state: GameState) {
  return state.players[state.currentPlayerIndex];
}

function getColor(playerId: PlayerId): PlayerColor {
  return playerId as PlayerColor;
}

/** True if a cell is safe (cannot be captured on) */
export function isSafeCell(cellIndex: number): boolean {
  // Home column cells (52+) are always safe
  if (cellIndex >= OUTER_CELLS) return true;
  return ALL_SAFE_CELLS.has(cellIndex);
}

// ─────────────────────────────────────────────
// Move Calculation
// ─────────────────────────────────────────────

/**
 * Calculates where a piece would land after moving `diceValue` steps.
 * Returns the new cellIndex, or -1 if the move is invalid (overshoots home).
 */
export function calculateNewPosition(
  piece: Piece,
  diceValue: number
): number | null {
  const color = getColor(piece.playerId);
  const path = PATHS[color];

  // Piece in base: can only exit with a 6
  if (piece.cellIndex === IN_BASE) {
    if (diceValue === 6) {
      return ENTRY_CELLS[color];
    }
    return null; // cannot move
  }

  const currentStep = stepsAlong(color, piece.cellIndex);
  if (currentStep === -1) return null; // not on this color's path (should not happen)

  const newStep = currentStep + diceValue;
  const maxStep = path.length - 1; // 57

  if (newStep > maxStep) {
    return null; // overshoots — invalid, must land exactly
  }

  return path[newStep];
}

/**
 * Returns true if a piece can legally move with the given dice value.
 */
export function canMove(piece: Piece, diceValue: number): boolean {
  if (piece.finished) return false;
  return calculateNewPosition(piece, diceValue) !== null;
}

/**
 * Returns all pieces the current player can legally move.
 */
export function getMovablePieces(state: GameState): Piece[] {
  if (state.diceValue === null) return [];
  const currentPlayer = getCurrentPlayer(state);
  return getPiecesForPlayer(state, currentPlayer.id).filter((p) =>
    canMove(p, state.diceValue!)
  );
}

// ─────────────────────────────────────────────
// Move Validation
// ─────────────────────────────────────────────

export interface MoveValidationResult {
  valid: boolean;
  reason?: string;
}

export function validateMove(
  state: GameState,
  pieceId: PieceId
): MoveValidationResult {
  const currentPlayer = getCurrentPlayer(state);

  if (state.status !== "in_progress") {
    return { valid: false, reason: "Game is not in progress" };
  }

  if (state.turnPhase !== "move") {
    return { valid: false, reason: "Not the move phase" };
  }

  if (state.diceValue === null) {
    return { valid: false, reason: "No dice value" };
  }

  const piece = getPiece(state, pieceId);
  if (!piece) {
    return { valid: false, reason: "Piece not found" };
  }

  if (piece.playerId !== currentPlayer.id) {
    return { valid: false, reason: "Not your piece" };
  }

  if (piece.finished) {
    return { valid: false, reason: "Piece already finished" };
  }

  const newPos = calculateNewPosition(piece, state.diceValue);
  if (newPos === null) {
    return { valid: false, reason: "Invalid move (overshoots or no 6 to exit base)" };
  }

  return { valid: true };
}

// ─────────────────────────────────────────────
// Move Application
// ─────────────────────────────────────────────

export interface MoveResult {
  newState: GameState;
  capturedPieceId: PieceId | null;
  pieceFinished: boolean;
}

/**
 * Applies a move to the game state. Assumes validateMove returned valid.
 * Returns the updated state, whether a capture occurred, and whether the piece finished.
 */
export function applyMove(state: GameState, pieceId: PieceId): MoveResult {
  const piece = getPiece(state, pieceId)!;
  const newCellIndex = calculateNewPosition(piece, state.diceValue!)!;
  const color = getColor(piece.playerId);
  const isHomeColumn = newCellIndex >= OUTER_CELLS;
  const isFinish = newCellIndex === OUTER_CELLS + HOME_COLUMN_LENGTH - 1; // cell 57

  // Check capture: any opponent piece on the landing cell (only on outer board, non-safe)
  let capturedPieceId: PieceId | null = null;
  let newPieces = state.pieces.map((p) => ({ ...p }));

  if (!isHomeColumn && !isSafeCell(newCellIndex)) {
    const victim = newPieces.find(
      (p) =>
        p.cellIndex === newCellIndex &&
        p.playerId !== piece.playerId &&
        !p.finished
    );
    if (victim && !state.shieldedPieces[victim.id]) {
      capturedPieceId = victim.id;
      // Send victim back to base
      newPieces = newPieces.map((p) =>
        p.id === victim.id ? { ...p, cellIndex: IN_BASE } : p
      );
    }
  }

  // Move the piece
  newPieces = newPieces.map((p) =>
    p.id === pieceId
      ? { ...p, cellIndex: newCellIndex, finished: isFinish }
      : p
  );

  // Tick down shield on this piece if it moved through a safe cell
  // (shield only consumed when a capture attempt happens, so just tick each turn end)
  // Shield ticking happens in advanceTurn, not here.

  const newState: GameState = {
    ...state,
    pieces: newPieces,
  };

  return { newState, capturedPieceId, pieceFinished: isFinish };
}

// ─────────────────────────────────────────────
// Win Detection
// ─────────────────────────────────────────────

export function checkWin(state: GameState, playerId: PlayerId): boolean {
  return getPiecesForPlayer(state, playerId).every((p) => p.finished);
}

// ─────────────────────────────────────────────
// Turn Advancement
// ─────────────────────────────────────────────

/**
 * Determines whether the current player gets a bonus roll.
 * Bonus roll if: rolled a 6 AND bonusRollsUsed < MAX_BONUS_ROLLS.
 */
export function shouldGrantBonusRoll(state: GameState): boolean {
  return (
    state.diceValue === 6 &&
    state.bonusRollsUsed < 2 // allows up to 3 total rolls (0, 1, 2 prior bonus)
  );
}

/**
 * Advances to the next player's turn.
 * Ticks down shield and freeze counters.
 * Skips frozen players.
 */
export function advanceTurn(state: GameState): GameState {
  const playerCount = state.players.length;
  let nextIndex = (state.currentPlayerIndex + 1) % playerCount;

  // Tick down shields and freezes for the player whose turn just ended
  const currentPlayerId = state.players[state.currentPlayerIndex].id;

  // Tick shield counters
  const newShields: Record<string, number> = {};
  for (const [pieceId, turns] of Object.entries(state.shieldedPieces)) {
    const piece = state.pieces.find((p) => p.id === pieceId);
    if (piece && piece.playerId === currentPlayerId) {
      // Shield ticks when the shielded player's turn ends
      if (turns - 1 > 0) newShields[pieceId] = turns - 1;
    } else {
      newShields[pieceId] = turns;
    }
  }

  // Tick freeze counters and skip frozen next player if needed
  const newFreezes: Record<string, number> = { ...state.frozenPlayers };
  const nextPlayerId = state.players[nextIndex].id;
  if (newFreezes[nextPlayerId] && newFreezes[nextPlayerId] > 0) {
    newFreezes[nextPlayerId] = newFreezes[nextPlayerId] - 1;
    // Skip this player's turn
    nextIndex = (nextIndex + 1) % playerCount;
  }

  return {
    ...state,
    currentPlayerIndex: nextIndex,
    turnPhase: "roll",
    diceValue: null,
    bonusRollsUsed: 0,
    shieldedPieces: newShields,
    frozenPlayers: newFreezes,
    doubleMarchMovesLeft: 0,
  };
}
