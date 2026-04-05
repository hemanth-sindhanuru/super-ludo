// ─────────────────────────────────────────────
// Primitive IDs
// ─────────────────────────────────────────────

export type PlayerId = string; // e.g. "red" | "blue" | "green" | "yellow"
export type PieceId = string;  // e.g. "red-0", "blue-2"
export type SuperpowerId =
  | "blitz_roll"
  | "phantom_step"
  | "iron_shield"
  | "recall"
  | "mirror_swap"
  | "time_freeze"
  | "double_march";

// ─────────────────────────────────────────────
// Players & Pieces
// ─────────────────────────────────────────────

export type PlayerColor = "red" | "blue" | "green" | "yellow";

export interface Player {
  id: PlayerId;        // same as color
  color: PlayerColor;
  nickname: string;
  connected: boolean;
}

/** Cell index: -1 = in base, 0–51 = outer board, 52–57 = home column (color-specific) */
export interface Piece {
  id: PieceId;
  playerId: PlayerId;
  cellIndex: number;   // -1 = in base, 0-51 outer, 52-57 home column
  finished: boolean;   // true = reached center
}

// ─────────────────────────────────────────────
// Superpowers
// ─────────────────────────────────────────────

export type TargetingType =
  | "none"           // self — no target needed
  | "own_piece"      // one of your pieces on the board
  | "enemy_piece"    // one opponent piece on the board
  | "any_two_pieces" // any two pieces on the outer board
  | "opponent";      // a whole player (for freeze)

export interface SuperpowerDefinition {
  id: SuperpowerId;
  name: string;
  description: string;
  targetingType: TargetingType;
}

export interface SuperpowerInstance {
  id: SuperpowerId;
  instanceKey: string; // unique per card so duplicates are distinguishable
}

// ─────────────────────────────────────────────
// Game State
// ─────────────────────────────────────────────

export type GameStatus = "waiting" | "in_progress" | "game_over";
export type TurnPhase = "roll" | "move" | "superpower_target";

export interface GameLogEntry {
  timestamp: number;
  message: string;
  type: "move" | "capture" | "superpower" | "system";
}

export interface GameState {
  roomCode: string;
  status: GameStatus;
  players: Player[];
  currentPlayerIndex: number;
  turnPhase: TurnPhase;
  diceValue: number | null;
  bonusRollsUsed: number;         // tracks consecutive 6s (max 3)
  pieces: Piece[];                // all 16 pieces
  superpowerInventory: Record<PlayerId, SuperpowerInstance[]>;
  shieldedPieces: Record<PieceId, number>;  // pieceId → turns remaining
  frozenPlayers: Record<PlayerId, number>;  // playerId → turns remaining
  winner: PlayerId | null;
  turnTimer: number;              // seconds remaining
  log: GameLogEntry[];            // last 20 entries
  // For Double March — track how many pieces have been moved this turn
  doubleMarchMovesLeft: number;
}

// ─────────────────────────────────────────────
// WebSocket Messages — Client → Server
// ─────────────────────────────────────────────

export interface JoinRoomMessage {
  type: "JOIN_ROOM";
  roomCode: string;
  nickname: string;
  playerId: PlayerId;
}

export interface ReadyMessage {
  type: "READY";
}

export interface RollDiceMessage {
  type: "ROLL_DICE";
  // For Blitz Roll: after first roll the client sends chosen value
  chosenValue?: number;
}

export interface MovePieceMessage {
  type: "MOVE_PIECE";
  pieceId: PieceId;
}

export interface UseSuperpowerMessage {
  type: "USE_SUPERPOWER";
  instanceKey: string;
  superpowerId: SuperpowerId;
  targetPieceId?: PieceId;        // for piece-targeting powers
  targetPieceId2?: PieceId;       // for mirror_swap second piece
  targetPlayerId?: PlayerId;      // for time_freeze
}

export interface LeaveRoomMessage {
  type: "LEAVE_ROOM";
}

export type ClientMessage =
  | JoinRoomMessage
  | ReadyMessage
  | RollDiceMessage
  | MovePieceMessage
  | UseSuperpowerMessage
  | LeaveRoomMessage;

// ─────────────────────────────────────────────
// WebSocket Messages — Server → Client
// ─────────────────────────────────────────────

export interface GameStateMessage {
  type: "GAME_STATE";
  state: GameState;
}

export interface PlayerJoinedMessage {
  type: "PLAYER_JOINED";
  player: Player;
}

export interface PlayerLeftMessage {
  type: "PLAYER_LEFT";
  playerId: PlayerId;
}

export interface SuperpowerActivatedMessage {
  type: "SUPERPOWER_ACTIVATED";
  playerId: PlayerId;
  superpowerId: SuperpowerId;
  // For blitz roll: the two dice values to choose from
  blitzOptions?: [number, number];
}

export interface GameOverMessage {
  type: "GAME_OVER";
  winner: PlayerId;
}

export interface ErrorMessage {
  type: "ERROR";
  code: string;
  message: string;
}

/** Sent only to the joining connection to tell them their assigned player ID */
export interface YouAreMessage {
  type: "YOU_ARE";
  playerId: PlayerId;
}

export type ServerMessage =
  | GameStateMessage
  | PlayerJoinedMessage
  | PlayerLeftMessage
  | SuperpowerActivatedMessage
  | GameOverMessage
  | ErrorMessage
  | YouAreMessage;
