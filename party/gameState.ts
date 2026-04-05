/**
 * GameState factory and reducer.
 * All state transitions are pure — no I/O.
 */

import type {
  GameState,
  Piece,
  Player,
  PlayerId,
} from "../types/game";
import type { PlayerColor } from "../types/game";
import { IN_BASE, TURN_TIMER_SECONDS } from "../lib/ludo/constants";
import { assignStartingSuperpowers } from "./superpowerEngine";

const COLORS: PlayerColor[] = ["red", "blue", "green", "yellow"];

// ─────────────────────────────────────────────
// Factory: create initial game state
// ─────────────────────────────────────────────

export function createInitialState(
  roomCode: string,
  players: Player[]
): GameState {
  const pieces: Piece[] = [];

  for (const player of players) {
    for (let i = 0; i < 4; i++) {
      pieces.push({
        id: `${player.id}-${i}`,
        playerId: player.id,
        cellIndex: IN_BASE,
        finished: false,
      });
    }
  }

  const base: GameState = {
    roomCode,
    status: "waiting",
    players,
    currentPlayerIndex: 0,
    turnPhase: "roll",
    diceValue: null,
    bonusRollsUsed: 0,
    pieces,
    superpowerInventory: {},
    shieldedPieces: {},
    frozenPlayers: {},
    winner: null,
    turnTimer: TURN_TIMER_SECONDS,
    log: [],
    doubleMarchMovesLeft: 0,
  };

  return base;
}

/** Transition state to in_progress and assign starting superpowers */
export function startGame(state: GameState): GameState {
  const withSuperpowers = assignStartingSuperpowers(state);
  return {
    ...withSuperpowers,
    status: "in_progress",
    turnTimer: TURN_TIMER_SECONDS,
  };
}

// ─────────────────────────────────────────────
// Log helpers
// ─────────────────────────────────────────────

export function addLogEntry(
  state: GameState,
  message: string,
  type: GameState["log"][0]["type"]
): GameState {
  const entry = { timestamp: Date.now(), message, type };
  const newLog = [...state.log, entry].slice(-20); // keep last 20
  return { ...state, log: newLog };
}

// ─────────────────────────────────────────────
// Player management (for waiting room)
// ─────────────────────────────────────────────

export function addPlayer(state: GameState, player: Player): GameState {
  if (state.players.find((p) => p.id === player.id)) {
    // Reconnect: mark as connected
    return {
      ...state,
      players: state.players.map((p) =>
        p.id === player.id ? { ...p, connected: true, nickname: player.nickname } : p
      ),
    };
  }

  // Create the 4 pieces for this new player
  const newPieces: Piece[] = Array.from({ length: 4 }, (_, i) => ({
    id: `${player.id}-${i}`,
    playerId: player.id,
    cellIndex: IN_BASE,
    finished: false,
  }));

  return {
    ...state,
    players: [...state.players, player],
    pieces: [...state.pieces, ...newPieces],
  };
}

export function markPlayerDisconnected(state: GameState, playerId: PlayerId): GameState {
  return {
    ...state,
    players: state.players.map((p) =>
      p.id === playerId ? { ...p, connected: false } : p
    ),
  };
}
