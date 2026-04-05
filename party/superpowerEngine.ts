/**
 * Superpower application engine — pure reducers, one per superpower.
 * Each function takes the current GameState and targeting info, returns new GameState.
 */

import type {
  GameState,
  PieceId,
  PlayerId,
  SuperpowerId,
  SuperpowerInstance,
} from "../types/game";
import type { PlayerColor } from "../types/game";
import {
  ALL_SUPERPOWER_IDS,
  SUPERPOWER_DEFINITIONS,
} from "../lib/superpowers/definitions";
import {
  ENTRY_CELLS,
  IN_BASE,
  OUTER_CELLS,
  SHIELD_DURATION_TURNS,
  STARTING_SUPERPOWERS,
} from "../lib/ludo/constants";
import { getCurrentPlayer } from "./ludoEngine";

// ─────────────────────────────────────────────
// Inventory Management
// ─────────────────────────────────────────────

function randomSuperpowers(count: number): SuperpowerInstance[] {
  const instances: SuperpowerInstance[] = [];
  const ids = [...ALL_SUPERPOWER_IDS];
  // Shuffle
  for (let i = ids.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [ids[i], ids[j]] = [ids[j], ids[i]];
  }
  for (let i = 0; i < count; i++) {
    const id = ids[i % ids.length];
    instances.push({ id, instanceKey: `${id}-${Date.now()}-${i}` });
  }
  return instances;
}

/** Assign starting superpowers to all players */
export function assignStartingSuperpowers(
  state: GameState
): GameState {
  const inventory: Record<PlayerId, SuperpowerInstance[]> = {};
  for (const player of state.players) {
    inventory[player.id] = randomSuperpowers(STARTING_SUPERPOWERS);
  }
  return { ...state, superpowerInventory: inventory };
}

/** Award one superpower when a piece finishes */
export function awardSuperpower(state: GameState, playerId: PlayerId): GameState {
  const newInstance = randomSuperpowers(1)[0];
  const existing = state.superpowerInventory[playerId] ?? [];
  return {
    ...state,
    superpowerInventory: {
      ...state.superpowerInventory,
      [playerId]: [...existing, newInstance],
    },
  };
}

/** Remove a used superpower from the player's inventory */
function consumeSuperpower(
  state: GameState,
  playerId: PlayerId,
  instanceKey: string
): GameState {
  const inventory = state.superpowerInventory[playerId] ?? [];
  return {
    ...state,
    superpowerInventory: {
      ...state.superpowerInventory,
      [playerId]: inventory.filter((s) => s.instanceKey !== instanceKey),
    },
  };
}

// ─────────────────────────────────────────────
// Superpower Reducers
// ─────────────────────────────────────────────

/** BLITZ ROLL: handled in party/index.ts (needs two dice rolls with async pause for player choice) */
export function applyBlitzRoll(state: GameState): GameState {
  // The server rolls dice, sends SUPERPOWER_ACTIVATED with blitzOptions to client.
  // After client chooses, server receives ROLL_DICE with chosenValue.
  // This function just marks the turn phase so the client knows to choose.
  return { ...state, turnPhase: "superpower_target" };
}

/** PHANTOM STEP: move one of your pieces to any safe cell on the outer board */
export function applyPhantomStep(
  state: GameState,
  targetPieceId: PieceId,
  targetCell: number
): GameState {
  const newPieces = state.pieces.map((p) =>
    p.id === targetPieceId ? { ...p, cellIndex: targetCell } : p
  );
  return { ...state, pieces: newPieces };
}

/** IRON SHIELD: piece cannot be captured for SHIELD_DURATION_TURNS turns */
export function applyIronShield(
  state: GameState,
  targetPieceId: PieceId
): GameState {
  return {
    ...state,
    shieldedPieces: {
      ...state.shieldedPieces,
      [targetPieceId]: SHIELD_DURATION_TURNS,
    },
  };
}

/** RECALL: teleport an enemy piece back to their board entry cell (not base) */
export function applyRecall(
  state: GameState,
  targetPieceId: PieceId
): GameState {
  const targetPiece = state.pieces.find((p) => p.id === targetPieceId);
  if (!targetPiece) return state;

  const color = targetPiece.playerId as PlayerColor;
  const entryCell = ENTRY_CELLS[color];

  const newPieces = state.pieces.map((p) =>
    p.id === targetPieceId ? { ...p, cellIndex: entryCell } : p
  );
  return { ...state, pieces: newPieces };
}

/** MIRROR SWAP: swap positions of any two pieces on the outer board */
export function applyMirrorSwap(
  state: GameState,
  pieceId1: PieceId,
  pieceId2: PieceId
): GameState {
  const p1 = state.pieces.find((p) => p.id === pieceId1);
  const p2 = state.pieces.find((p) => p.id === pieceId2);
  if (!p1 || !p2) return state;

  const cell1 = p1.cellIndex;
  const cell2 = p2.cellIndex;

  const newPieces = state.pieces.map((p) => {
    if (p.id === pieceId1) return { ...p, cellIndex: cell2 };
    if (p.id === pieceId2) return { ...p, cellIndex: cell1 };
    return p;
  });
  return { ...state, pieces: newPieces };
}

/** TIME FREEZE: freeze the next occurrence of target player's turn (skip it once) */
export function applyTimeFreeze(
  state: GameState,
  targetPlayerId: PlayerId
): GameState {
  const currentFreezeCount = state.frozenPlayers[targetPlayerId] ?? 0;
  return {
    ...state,
    frozenPlayers: {
      ...state.frozenPlayers,
      [targetPlayerId]: currentFreezeCount + 1,
    },
  };
}

/**
 * DOUBLE MARCH: allow moving two pieces this turn.
 * Sets doubleMarchMovesLeft = 2 so the server knows to allow two MOVE_PIECE messages.
 */
export function applyDoubleMarch(state: GameState): GameState {
  return { ...state, doubleMarchMovesLeft: 2 };
}

// ─────────────────────────────────────────────
// Dispatch
// ─────────────────────────────────────────────

export interface ApplySuperpowerOptions {
  instanceKey: string;
  superpowerId: SuperpowerId;
  targetPieceId?: PieceId;
  targetPieceId2?: PieceId;
  targetPlayerId?: PlayerId;
  // For phantom_step: the chosen destination cell
  targetCellIndex?: number;
}

export function applySuperpowerToState(
  state: GameState,
  options: ApplySuperpowerOptions
): GameState | null {
  const currentPlayer = getCurrentPlayer(state);
  let newState = consumeSuperpower(state, currentPlayer.id, options.instanceKey);

  switch (options.superpowerId) {
    case "blitz_roll":
      return applyBlitzRoll(newState);

    case "phantom_step":
      if (options.targetPieceId == null || options.targetCellIndex == null)
        return null;
      return applyPhantomStep(newState, options.targetPieceId, options.targetCellIndex);

    case "iron_shield":
      if (options.targetPieceId == null) return null;
      return applyIronShield(newState, options.targetPieceId);

    case "recall":
      if (options.targetPieceId == null) return null;
      return applyRecall(newState, options.targetPieceId);

    case "mirror_swap":
      if (options.targetPieceId == null || options.targetPieceId2 == null)
        return null;
      return applyMirrorSwap(newState, options.targetPieceId, options.targetPieceId2);

    case "time_freeze":
      if (options.targetPlayerId == null) return null;
      return applyTimeFreeze(newState, options.targetPlayerId);

    case "double_march":
      return applyDoubleMarch(newState);

    default:
      return null;
  }
}
