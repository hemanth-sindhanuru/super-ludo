/**
 * PartyKit server — the authoritative real-time game server.
 * One Party instance = one game room.
 * Runs on Cloudflare Workers Durable Objects via PartyKit.
 */

import type * as Party from "partykit/server";
import type {
  ClientMessage,
  GameState,
  PlayerId,
  ServerMessage,
} from "../types/game";
import type { PlayerColor } from "../types/game";
import {
  createInitialState,
  startGame,
  addPlayer,
  markPlayerDisconnected,
  addLogEntry,
} from "./gameState";
import {
  validateMove,
  applyMove,
  getMovablePieces,
  checkWin,
  shouldGrantBonusRoll,
  advanceTurn,
  getCurrentPlayer,
} from "./ludoEngine";
import { applySuperpowerToState, awardSuperpower } from "./superpowerEngine";
import { TURN_TIMER_SECONDS } from "../lib/ludo/constants";

const COLORS: PlayerColor[] = ["red", "blue", "green", "yellow"];
const MIN_PLAYERS = 2;
const MAX_PLAYERS = 4;

export default class LudoParty implements Party.Server {
  state: GameState | null = null;
  timerInterval: ReturnType<typeof setInterval> | null = null;

  // Track which connection ID maps to which player ID
  connectionPlayerMap = new Map<string, PlayerId>();

  constructor(readonly room: Party.Room) {}

  // ─────────────────────────────────────────────
  // Connection lifecycle
  // ─────────────────────────────────────────────

  onConnect(conn: Party.Connection) {
    // Send current state to newly connected client immediately
    if (this.state) {
      this.sendTo(conn, { type: "GAME_STATE", state: this.state });
    }
  }

  onClose(conn: Party.Connection) {
    const playerId = this.connectionPlayerMap.get(conn.id);
    if (playerId && this.state) {
      this.state = markPlayerDisconnected(this.state, playerId);
      this.connectionPlayerMap.delete(conn.id);
      this.broadcast({ type: "PLAYER_LEFT", playerId });
    }
  }

  // ─────────────────────────────────────────────
  // Message handling
  // ─────────────────────────────────────────────

  onMessage(message: string, sender: Party.Connection) {
    let msg: ClientMessage;
    try {
      msg = JSON.parse(message) as ClientMessage;
    } catch {
      return;
    }

    switch (msg.type) {
      case "JOIN_ROOM":
        this.handleJoin(sender, msg.playerId, msg.nickname);
        break;
      case "READY":
        this.handleReady(sender);
        break;
      case "ROLL_DICE":
        this.handleRollDice(sender, msg.chosenValue);
        break;
      case "MOVE_PIECE":
        this.handleMovePiece(sender, msg.pieceId);
        break;
      case "USE_SUPERPOWER":
        this.handleUseSuperpower(sender, msg);
        break;
      case "LEAVE_ROOM":
        this.onClose(sender);
        break;
    }
  }

  // ─────────────────────────────────────────────
  // Handlers
  // ─────────────────────────────────────────────

  private handleJoin(
    conn: Party.Connection,
    requestedPlayerId: PlayerId,
    nickname: string
  ) {
    if (!this.state) {
      // First player creates the room
      this.state = createInitialState(this.room.id, []);
    }

    if (this.state.status !== "waiting") {
      // Allow reconnect only
      const existing = this.state.players.find((p) => p.id === requestedPlayerId);
      if (!existing) {
        this.sendTo(conn, {
          type: "ERROR",
          code: "GAME_IN_PROGRESS",
          message: "Game already started",
        });
        return;
      }
      this.connectionPlayerMap.set(conn.id, requestedPlayerId);
      this.state = addPlayer(this.state, { ...existing, connected: true });
      this.sendTo(conn, { type: "YOU_ARE", playerId: requestedPlayerId });
      this.sendTo(conn, { type: "GAME_STATE", state: this.state });
      return;
    }

    if (this.state.players.length >= MAX_PLAYERS) {
      this.sendTo(conn, {
        type: "ERROR",
        code: "ROOM_FULL",
        message: "Room is full",
      });
      return;
    }

    // Assign the next available color
    const usedColors = new Set(this.state.players.map((p) => p.color));
    const color = COLORS.find((c) => !usedColors.has(c))!;

    const player = {
      id: color,
      color,
      nickname,
      connected: true,
    };

    this.connectionPlayerMap.set(conn.id, player.id);
    this.state = addPlayer(this.state, player);

    // Tell this connection who they are before broadcasting state
    this.sendTo(conn, { type: "YOU_ARE", playerId: player.id });
    this.broadcast({ type: "PLAYER_JOINED", player });
    this.broadcastState();
  }

  private handleReady(conn: Party.Connection) {
    if (!this.state || this.state.status !== "waiting") return;
    if (this.state.players.length < MIN_PLAYERS) return;

    // Any player can trigger start once min players are present
    this.state = startGame(this.state);
    this.state = addLogEntry(this.state, "Game started!", "system");
    this.broadcastState();
    this.startTurnTimer();
  }

  private handleRollDice(conn: Party.Connection, chosenValue?: number) {
    if (!this.state || this.state.status !== "in_progress") return;

    const playerId = this.connectionPlayerMap.get(conn.id);
    if (!playerId) return;

    const currentPlayer = getCurrentPlayer(this.state);
    if (currentPlayer.id !== playerId) return;

    if (
      this.state.turnPhase !== "roll" &&
      !(this.state.turnPhase === "superpower_target" && chosenValue != null)
    )
      return;

    // Blitz Roll chosen value path
    if (chosenValue != null) {
      this.state = {
        ...this.state,
        diceValue: chosenValue,
        turnPhase: "move",
      };
      this.broadcastState();
      this.autoPassIfNoMoves();
      return;
    }

    const roll = this.rollDie();
    this.state = {
      ...this.state,
      diceValue: roll,
      turnPhase: "move",
    };

    this.state = addLogEntry(
      this.state,
      `${currentPlayer.nickname} rolled a ${roll}`,
      "move"
    );

    this.broadcastState();
    this.autoPassIfNoMoves();
  }

  private handleMovePiece(conn: Party.Connection, pieceId: string) {
    if (!this.state || this.state.status !== "in_progress") return;

    const playerId = this.connectionPlayerMap.get(conn.id);
    if (!playerId) return;

    const currentPlayer = getCurrentPlayer(this.state);
    if (currentPlayer.id !== playerId) return;

    const validation = validateMove(this.state, pieceId);
    if (!validation.valid) {
      this.sendTo(conn, {
        type: "ERROR",
        code: "INVALID_MOVE",
        message: validation.reason ?? "Invalid move",
      });
      return;
    }

    const { newState, capturedPieceId, pieceFinished } = applyMove(
      this.state,
      pieceId
    );
    this.state = newState;

    const piece = this.state.pieces.find((p) => p.id === pieceId)!;

    if (capturedPieceId) {
      const victim = this.state.pieces.find((p) => p.id === capturedPieceId)!;
      this.state = addLogEntry(
        this.state,
        `${currentPlayer.nickname} captured ${victim.playerId}'s piece!`,
        "capture"
      );
    }

    if (pieceFinished) {
      this.state = addLogEntry(
        this.state,
        `${currentPlayer.nickname} got a piece home!`,
        "system"
      );
      // Award a superpower
      this.state = awardSuperpower(this.state, currentPlayer.id);
    }

    // Check win condition
    if (checkWin(this.state, currentPlayer.id)) {
      this.state = {
        ...this.state,
        status: "game_over",
        winner: currentPlayer.id,
      };
      this.state = addLogEntry(
        this.state,
        `${currentPlayer.nickname} wins!`,
        "system"
      );
      this.stopTurnTimer();
      this.broadcastState();
      this.broadcast({ type: "GAME_OVER", winner: currentPlayer.id });
      return;
    }

    // Double March: allow another move
    if (this.state.doubleMarchMovesLeft > 0) {
      this.state = {
        ...this.state,
        doubleMarchMovesLeft: this.state.doubleMarchMovesLeft - 1,
      };
      // Stay in move phase if more moves remain
      if (this.state.doubleMarchMovesLeft > 0) {
        this.broadcastState();
        return;
      }
    }

    // Bonus roll on 6
    if (shouldGrantBonusRoll(this.state)) {
      this.state = {
        ...this.state,
        turnPhase: "roll",
        diceValue: null,
        bonusRollsUsed: this.state.bonusRollsUsed + 1,
      };
    } else {
      this.state = advanceTurn(this.state);
    }

    this.state = { ...this.state, turnTimer: TURN_TIMER_SECONDS };
    this.broadcastState();
  }

  private handleUseSuperpower(conn: Party.Connection, msg: Extract<ClientMessage, { type: "USE_SUPERPOWER" }>) {
    if (!this.state || this.state.status !== "in_progress") return;

    const playerId = this.connectionPlayerMap.get(conn.id);
    if (!playerId) return;

    const currentPlayer = getCurrentPlayer(this.state);
    if (currentPlayer.id !== playerId) return;

    // Validate the player owns this superpower instance
    const inventory = this.state.superpowerInventory[playerId] ?? [];
    const instance = inventory.find((s) => s.instanceKey === msg.instanceKey);
    if (!instance) {
      this.sendTo(conn, {
        type: "ERROR",
        code: "INVALID_SUPERPOWER",
        message: "You don't have that superpower",
      });
      return;
    }

    // For blitz_roll: roll two dice, send options to client, wait for choice
    if (msg.superpowerId === "blitz_roll") {
      const roll1 = this.rollDie();
      const roll2 = this.rollDie();
      // Consume the superpower
      const inventory2 = this.state.superpowerInventory[playerId].filter(
        (s) => s.instanceKey !== msg.instanceKey
      );
      this.state = {
        ...this.state,
        superpowerInventory: {
          ...this.state.superpowerInventory,
          [playerId]: inventory2,
        },
        turnPhase: "superpower_target",
      };
      this.broadcast({
        type: "SUPERPOWER_ACTIVATED",
        playerId,
        superpowerId: "blitz_roll",
        blitzOptions: [roll1, roll2],
      });
      this.broadcastState();
      return;
    }

    const newState = applySuperpowerToState(this.state, {
      instanceKey: msg.instanceKey,
      superpowerId: msg.superpowerId,
      targetPieceId: msg.targetPieceId,
      targetPieceId2: msg.targetPieceId2,
      targetPlayerId: msg.targetPlayerId,
    });

    if (!newState) {
      this.sendTo(conn, {
        type: "ERROR",
        code: "INVALID_SUPERPOWER",
        message: "Invalid superpower usage",
      });
      return;
    }

    this.state = newState;
    this.state = addLogEntry(
      this.state,
      `${currentPlayer.nickname} used ${msg.superpowerId.replace(/_/g, " ")}!`,
      "superpower"
    );

    this.broadcast({
      type: "SUPERPOWER_ACTIVATED",
      playerId,
      superpowerId: msg.superpowerId,
    });

    // Powers that don't end the turn: double_march, iron_shield, phantom_step
    // Powers that end the turn: recall, mirror_swap, time_freeze
    const endsTurn = ["recall", "mirror_swap", "time_freeze"].includes(
      msg.superpowerId
    );
    if (endsTurn) {
      this.state = advanceTurn(this.state);
    }

    this.broadcastState();
  }

  // ─────────────────────────────────────────────
  // Turn timer
  // ─────────────────────────────────────────────

  private startTurnTimer() {
    this.stopTurnTimer();
    this.timerInterval = setInterval(() => {
      if (!this.state || this.state.status !== "in_progress") return;

      this.state = { ...this.state, turnTimer: this.state.turnTimer - 5 };

      if (this.state.turnTimer <= 0) {
        // Auto-advance turn
        this.state = advanceTurn(this.state);
        this.state = { ...this.state, turnTimer: TURN_TIMER_SECONDS };
        this.state = addLogEntry(this.state, "Turn timed out — skipped", "system");
      }

      this.broadcastState();
    }, 5000);
  }

  private stopTurnTimer() {
    if (this.timerInterval) {
      clearInterval(this.timerInterval);
      this.timerInterval = null;
    }
  }

  // ─────────────────────────────────────────────
  // Helpers
  // ─────────────────────────────────────────────

  private rollDie(): number {
    return Math.floor(Math.random() * 6) + 1;
  }

  private autoPassIfNoMoves() {
    if (!this.state) return;
    const movable = getMovablePieces(this.state);
    if (movable.length === 0) {
      // No valid moves — advance turn automatically
      this.state = addLogEntry(
        this.state,
        `${getCurrentPlayer(this.state).nickname} has no valid moves`,
        "system"
      );
      // Only advance if not a 6 (6 gives bonus roll)
      if (this.state.diceValue !== 6) {
        this.state = advanceTurn(this.state);
        this.state = { ...this.state, turnTimer: TURN_TIMER_SECONDS };
      } else {
        this.state = {
          ...this.state,
          turnPhase: "roll",
          diceValue: null,
          bonusRollsUsed: this.state.bonusRollsUsed + 1,
        };
      }
      this.broadcastState();
    }
  }

  private broadcastState() {
    if (this.state) {
      this.broadcast({ type: "GAME_STATE", state: this.state });
    }
  }

  private broadcast(msg: ServerMessage) {
    this.room.broadcast(JSON.stringify(msg));
  }

  private sendTo(conn: Party.Connection, msg: ServerMessage) {
    conn.send(JSON.stringify(msg));
  }
}

// Required PartyKit export
export const onFetch = async (req: Party.Request) => {
  return new Response("Super Ludo Party Server", { status: 200 });
};
