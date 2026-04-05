import type { PlayerColor } from "@/types/game";

// ─────────────────────────────────────────────
// Board Layout
// ─────────────────────────────────────────────

/** Total cells on the outer ring (shared by all colors) */
export const OUTER_CELLS = 52;

/** Home column length per color (cells 52–57 are the private home column) */
export const HOME_COLUMN_LENGTH = 6;

/** Total cells including home column: 0–51 outer, 52–57 home */
export const TOTAL_CELLS = OUTER_CELLS + HOME_COLUMN_LENGTH;

/** Piece is in base when cellIndex === IN_BASE */
export const IN_BASE = -1;

/** Maximum consecutive 6s before turn passes */
export const MAX_BONUS_ROLLS = 3;

/** Turn timer in seconds */
export const TURN_TIMER_SECONDS = 30;

/** Shield duration in turns */
export const SHIELD_DURATION_TURNS = 3;

// ─────────────────────────────────────────────
// Per-color entry and safe cells
// ─────────────────────────────────────────────

/**
 * The outer-board cell index where each color's piece enters the board.
 * Standard Ludo layout (0-indexed, counting clockwise from red's entry).
 */
export const ENTRY_CELLS: Record<PlayerColor, number> = {
  red: 0,
  blue: 13,
  green: 26,
  yellow: 39,
};

/**
 * The outer-board cell index just before each color's home column entry.
 * A piece at this cell on its next move enters home column cell 52.
 */
export const HOME_ENTRY_CELLS: Record<PlayerColor, number> = {
  red: 51,
  blue: 12,
  green: 25,
  yellow: 38,
};

/**
 * Safe cells on the outer board (starred cells in standard Ludo).
 * Pieces on these cells cannot be captured.
 * These are the 8 universal safe cells plus each color's entry cell.
 */
export const UNIVERSAL_SAFE_CELLS: number[] = [0, 8, 13, 21, 26, 34, 39, 47];

/** All safe cells including each color's entry (which is also always safe) */
export const ALL_SAFE_CELLS: Set<number> = new Set([
  ...UNIVERSAL_SAFE_CELLS,
  ...Object.values(ENTRY_CELLS),
]);

// ─────────────────────────────────────────────
// Board Grid (15×15 visual layout)
// ─────────────────────────────────────────────

/** The Ludo board is a 15×15 grid */
export const BOARD_GRID_SIZE = 15;

/** Each cell is this many pixels wide/tall at 100% scale */
export const CELL_SIZE = 48;

/** Total canvas size */
export const CANVAS_SIZE = BOARD_GRID_SIZE * CELL_SIZE; // 720px

// ─────────────────────────────────────────────
// Superpower economy
// ─────────────────────────────────────────────

/** Number of superpowers each player starts with */
export const STARTING_SUPERPOWERS = 2;
