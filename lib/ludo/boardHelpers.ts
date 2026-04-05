/**
 * Maps cell indices to (x, y) pixel coordinates on the 15×15 Ludo board canvas.
 *
 * Standard Ludo board layout:
 * - The board is a 15×15 grid
 * - The outer ring occupies rows 0–5, 6–8 (middle), 9–14
 * - Home columns run inward from each side
 * - The four colored home bases occupy each corner (6×6)
 *
 * Cell 0 = red's entry (bottom-left of right side, row 13, col 6)
 * Cells increase clockwise.
 *
 * This file provides:
 *   cellToPixel(cellIndex, color) → { x, y } center of the cell
 */

import type { PlayerColor } from "@/types/game";
import { CELL_SIZE, OUTER_CELLS } from "./constants";

interface Point {
  x: number;
  y: number;
}

/**
 * The 52 outer-board cells mapped to (col, row) on the 15×15 grid.
 * Starting from red's entry (row=13, col=6) going clockwise.
 *
 * Layout (col, row) — 0-indexed:
 * Red entry = (6, 13), travels up the right side, across the top,
 * down the left side, across the bottom, back to start.
 */
const OUTER_CELL_COORDS: [number, number][] = [
  // Red side: going up (col 6, rows 13 → 8)
  [6, 13], [6, 12], [6, 11], [6, 10], [6, 9], [6, 8],
  // Top-right corner turn + across top (row 6, cols 7 → 14, then row 7 col 8 is safe)
  [7, 8], [8, 8],
  // Blue side: across top (row 8→2 going up on col 8)
  [8, 7], [8, 6], [8, 5], [8, 4], [8, 3], [8, 2],
  // Blue entry top + across (row 1 col 7, row 0 col 6)
  [8, 1], [8, 0],
  // Green going across top (row 0, cols 7→1)
  [7, 0], [6, 0],
  [6, 1], [6, 2], [6, 3], [6, 4], [6, 5], [6, 6],
  [5, 6], [4, 6],
  // Yellow going left
  [4, 6], [4, 5], [4, 4], [4, 3], [4, 2], [4, 1],
  [4, 0], [3, 0],
  [2, 0], [1, 0], [0, 0], [0, 1], [0, 2], [0, 3], [0, 4], [0, 5],
  [0, 6], [0, 7], [0, 8],
  [1, 8], [2, 8],
  [2, 8], [2, 9], [2, 10], [2, 11], [2, 12], [2, 13],
  [2, 14], [3, 14],
  [4, 14], [5, 14], [6, 14], [7, 14],
  [8, 14], [8, 13], [8, 12], [8, 11], [8, 10], [8, 9],
];

/**
 * Home column coordinates per color (6 cells, going toward center).
 * These are the cells at indices 52–57 in the absolute coordinate space.
 * Each color has its own private set of visual columns.
 */
const HOME_COLUMN_COORDS: Record<PlayerColor, [number, number][]> = {
  red: [
    [7, 13], [7, 12], [7, 11], [7, 10], [7, 9], [7, 8],
  ],
  blue: [
    [7, 1], [7, 2], [7, 3], [7, 4], [7, 5], [7, 6],
  ],
  green: [
    [1, 7], [2, 7], [3, 7], [4, 7], [5, 7], [6, 7],
  ],
  yellow: [
    [13, 7], [12, 7], [11, 7], [10, 7], [9, 7], [8, 7],
  ],
};

/**
 * Base positions for each color's 4 pieces (shown when in base).
 * The 4 base cells are the colored corner quadrant circles.
 */
const BASE_COORDS: Record<PlayerColor, [number, number][]> = {
  red: [[1, 10], [2, 10], [1, 11], [2, 11]],
  blue: [[10, 1], [11, 1], [10, 2], [11, 2]],
  green: [[1, 1], [2, 1], [1, 2], [2, 2]],
  yellow: [[10, 10], [11, 10], [10, 11], [11, 11]],
};

/**
 * Converts a cell index + color to canvas pixel coordinates (center of cell).
 * @param cellIndex  -1 = in base, 0–51 = outer board, 52–57 = home column
 * @param color      The piece's color (needed for home column and base offset)
 * @param pieceSlot  0–3, used to offset pieces stacked in the same cell or base
 */
export function cellToPixel(
  cellIndex: number,
  color: PlayerColor,
  pieceSlot: number = 0
): Point {
  if (cellIndex === -1) {
    const baseSlots = BASE_COORDS[color];
    const [col, row] = baseSlots[pieceSlot % 4];
    return {
      x: col * CELL_SIZE + CELL_SIZE / 2,
      y: row * CELL_SIZE + CELL_SIZE / 2,
    };
  }

  if (cellIndex >= OUTER_CELLS) {
    // Home column
    const homeStep = cellIndex - OUTER_CELLS; // 0–5
    const coords = HOME_COLUMN_COORDS[color];
    if (!coords[homeStep]) {
      return { x: 0, y: 0 };
    }
    const [col, row] = coords[homeStep];
    return {
      x: col * CELL_SIZE + CELL_SIZE / 2,
      y: row * CELL_SIZE + CELL_SIZE / 2,
    };
  }

  // Outer board
  const coord = OUTER_CELL_COORDS[cellIndex];
  if (!coord) return { x: 0, y: 0 };
  const [col, row] = coord;

  // Slight offset when multiple pieces share a cell
  const offsets: [number, number][] = [
    [0, 0], [6, 0], [0, 6], [6, 6],
  ];
  const [ox, oy] = offsets[pieceSlot % 4];

  return {
    x: col * CELL_SIZE + CELL_SIZE / 2 + ox,
    y: row * CELL_SIZE + CELL_SIZE / 2 + oy,
  };
}
