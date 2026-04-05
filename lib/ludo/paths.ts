import type { PlayerColor } from "@/types/game";
import { OUTER_CELLS, HOME_COLUMN_LENGTH, ENTRY_CELLS } from "./constants";

/**
 * Returns the full path for a color as an array of outer-board cell indices
 * followed by home-column indices (52–57).
 *
 * Standard Ludo: each color starts at its ENTRY_CELL and travels clockwise
 * for 51 steps around the outer ring (landing on cells 0–51), then enters
 * its private home column (cells 52–57) on the 52nd step.
 *
 * The returned array has 58 entries:
 *   [0]  = entry cell (where piece enters after rolling a 6)
 *   ...
 *   [51] = last outer cell before home column entry
 *   [52] = home column step 1 (index 52)
 *   ...
 *   [57] = home column step 6 / finish (index 57)
 */
export function getPath(color: PlayerColor): number[] {
  const entry = ENTRY_CELLS[color];
  const outerPath: number[] = [];

  for (let i = 0; i < OUTER_CELLS; i++) {
    outerPath.push((entry + i) % OUTER_CELLS);
  }

  const homePath: number[] = [];
  for (let i = 0; i < HOME_COLUMN_LENGTH; i++) {
    homePath.push(OUTER_CELLS + i); // 52, 53, 54, 55, 56, 57
  }

  return [...outerPath, ...homePath];
}

/** Pre-computed paths for all 4 colors */
export const PATHS: Record<PlayerColor, number[]> = {
  red: getPath("red"),
  blue: getPath("blue"),
  green: getPath("green"),
  yellow: getPath("yellow"),
};

/**
 * Given a color and a cellIndex (absolute board position 0–57),
 * returns how many steps along the path that piece has traveled.
 * Returns -1 if the cell is not on this color's path.
 */
export function stepsAlong(color: PlayerColor, cellIndex: number): number {
  return PATHS[color].indexOf(cellIndex);
}
