"use client";

import { useEffect, useState } from "react";
import { useGameStore } from "@/store/gameStore";
import { CANVAS_SIZE, CELL_SIZE } from "@/lib/ludo/constants";
import { cellToPixel } from "@/lib/ludo/boardHelpers";
import type { Piece, PlayerColor } from "@/types/game";

const PIECE_COLORS: Record<PlayerColor, string> = {
  red: "#ef4444",
  blue: "#3b82f6",
  green: "#22c55e",
  yellow: "#eab308",
};

const SAFE_CELL_COLOR = "#f8f8f8";
const BOARD_CELL_COLORS: Record<PlayerColor, string> = {
  red: "#fee2e2",
  blue: "#dbeafe",
  green: "#dcfce7",
  yellow: "#fef9c3",
};

interface Props {
  onPieceClick: (pieceId: string, ownerId: string) => void;
}

export default function LudoBoard({ onPieceClick }: Props) {
  const { gameState, myPlayerId } = useGameStore();
  const [scale, setScale] = useState(1);

  useEffect(() => {
    function updateScale() {
      const maxW = Math.min(window.innerWidth - 32, 600);
      setScale(Math.min(1, maxW / CANVAS_SIZE));
    }
    updateScale();
    window.addEventListener("resize", updateScale);
    return () => window.removeEventListener("resize", updateScale);
  }, []);

  if (!gameState) return null;

  // Count pieces per cell for offset calculation
  const cellOccupancy: Record<number, number> = {};

  const pieceElements = gameState.pieces
    .filter((p) => !p.finished)
    .map((piece) => {
      const slot = cellOccupancy[piece.cellIndex] ?? 0;
      cellOccupancy[piece.cellIndex] = slot + 1;

      const color = piece.playerId as PlayerColor;
      const { x, y } = cellToPixel(piece.cellIndex, color, slot);
      const isShielded = !!gameState.shieldedPieces[piece.id];
      const isMovable =
        gameState.currentPlayerIndex >= 0 &&
        gameState.players[gameState.currentPlayerIndex]?.id === myPlayerId &&
        piece.playerId === myPlayerId &&
        gameState.turnPhase === "move";

      return (
        <div
          key={piece.id}
          onClick={() => onPieceClick(piece.id, piece.playerId)}
          style={{
            position: "absolute",
            left: x - 12,
            top: y - 12,
            width: 24,
            height: 24,
            borderRadius: "50%",
            backgroundColor: PIECE_COLORS[color],
            cursor: isMovable ? "pointer" : "default",
            border: isShielded
              ? "3px solid gold"
              : isMovable
              ? "3px solid white"
              : "2px solid rgba(0,0,0,0.3)",
            boxShadow: isShielded
              ? "0 0 8px gold"
              : isMovable
              ? "0 0 8px rgba(255,255,255,0.6)"
              : "0 2px 4px rgba(0,0,0,0.3)",
            transition: "left 0.3s ease, top 0.3s ease",
            zIndex: 10,
          }}
          title={`${piece.playerId} piece ${piece.id}`}
        />
      );
    });

  const size = CANVAS_SIZE * scale;

  return (
    <div
      style={{
        width: size,
        height: size,
        position: "relative",
        borderRadius: 12,
        overflow: "hidden",
        boxShadow: "0 25px 50px rgba(0,0,0,0.5)",
      }}
    >
      {/* Board background SVG */}
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${CANVAS_SIZE} ${CANVAS_SIZE}`}
        style={{ position: "absolute", top: 0, left: 0 }}
      >
        {/* Background */}
        <rect width={CANVAS_SIZE} height={CANVAS_SIZE} fill="#1e1b4b" />

        {/* Board grid cells (15x15) */}
        {Array.from({ length: 15 }).map((_, row) =>
          Array.from({ length: 15 }).map((_, col) => {
            const fill = getBoardCellColor(row, col);
            return (
              <rect
                key={`${row}-${col}`}
                x={col * CELL_SIZE + 1}
                y={row * CELL_SIZE + 1}
                width={CELL_SIZE - 2}
                height={CELL_SIZE - 2}
                fill={fill}
                rx={2}
              />
            );
          })
        )}

        {/* Home columns */}
        {renderHomeColumns()}

        {/* Center finish area */}
        <polygon
          points={`${7 * CELL_SIZE},${7 * CELL_SIZE} ${8 * CELL_SIZE},${7 * CELL_SIZE} ${7.5 * CELL_SIZE},${7.5 * CELL_SIZE}`}
          fill="#ef4444"
          opacity={0.8}
        />
        <polygon
          points={`${7 * CELL_SIZE},${8 * CELL_SIZE} ${8 * CELL_SIZE},${8 * CELL_SIZE} ${7.5 * CELL_SIZE},${7.5 * CELL_SIZE}`}
          fill="#22c55e"
          opacity={0.8}
        />
        <polygon
          points={`${7 * CELL_SIZE},${7 * CELL_SIZE} ${7 * CELL_SIZE},${8 * CELL_SIZE} ${7.5 * CELL_SIZE},${7.5 * CELL_SIZE}`}
          fill="#eab308"
          opacity={0.8}
        />
        <polygon
          points={`${8 * CELL_SIZE},${7 * CELL_SIZE} ${8 * CELL_SIZE},${8 * CELL_SIZE} ${7.5 * CELL_SIZE},${7.5 * CELL_SIZE}`}
          fill="#3b82f6"
          opacity={0.8}
        />
      </svg>

      {/* Pieces rendered as absolute-positioned divs for easy animation */}
      {pieceElements}
    </div>
  );
}

function getBoardCellColor(row: number, col: number): string {
  // Home bases (corners 6x6)
  if (row < 6 && col < 6) return "#dcfce7"; // green top-left
  if (row < 6 && col > 8) return "#dbeafe"; // blue top-right
  if (row > 8 && col < 6) return "#fef9c3"; // yellow bottom-left
  if (row > 8 && col > 8) return "#fee2e2"; // red bottom-right
  // Center square
  if (row >= 6 && row <= 8 && col >= 6 && col <= 8) return "#312e81";
  // Safe cells (white-ish)
  if (isBoardSafeCell(row, col)) return SAFE_CELL_COLOR;
  // Normal path cells
  if (isPathCell(row, col)) return "#e0e7ff";
  return "#1e1b4b"; // off-board
}

function isBoardSafeCell(row: number, col: number): boolean {
  // The 8 safe cells on the outer ring
  const safeCells: [number, number][] = [
    [6, 2], [2, 8], [8, 12], [12, 6],
    [8, 2], [2, 6], [6, 12], [12, 8],
  ];
  return safeCells.some(([r, c]) => r === row && c === col);
}

function isPathCell(row: number, col: number): boolean {
  // Outer ring: rows 6,8 or cols 6,8 within the valid path area
  const inMiddleRow = row === 7 && col >= 0 && col <= 14;
  const inMiddleCol = col === 7 && row >= 0 && row <= 14;
  const inOuterRow6 = row === 6 && col >= 1 && col <= 13;
  const inOuterRow8 = row === 8 && col >= 1 && col <= 13;
  const inOuterCol6 = col === 6 && row >= 1 && row <= 13;
  const inOuterCol8 = col === 8 && row >= 1 && row <= 13;
  return inMiddleRow || inMiddleCol || inOuterRow6 || inOuterRow8 || inOuterCol6 || inOuterCol8;
}

function renderHomeColumns() {
  const cols: React.ReactNode[] = [];
  // Red home column (col 7, rows 8–13)
  for (let r = 8; r <= 13; r++) {
    cols.push(
      <rect key={`rhc-${r}`} x={7 * CELL_SIZE + 1} y={r * CELL_SIZE + 1}
        width={CELL_SIZE - 2} height={CELL_SIZE - 2} fill="#fca5a5" rx={2} />
    );
  }
  // Blue home column (col 7, rows 1–6)
  for (let r = 1; r <= 6; r++) {
    cols.push(
      <rect key={`bhc-${r}`} x={7 * CELL_SIZE + 1} y={r * CELL_SIZE + 1}
        width={CELL_SIZE - 2} height={CELL_SIZE - 2} fill="#93c5fd" rx={2} />
    );
  }
  // Green home column (row 7, cols 1–6)
  for (let c = 1; c <= 6; c++) {
    cols.push(
      <rect key={`ghc-${c}`} x={c * CELL_SIZE + 1} y={7 * CELL_SIZE + 1}
        width={CELL_SIZE - 2} height={CELL_SIZE - 2} fill="#86efac" rx={2} />
    );
  }
  // Yellow home column (row 7, cols 8–13)
  for (let c = 8; c <= 13; c++) {
    cols.push(
      <rect key={`yhc-${c}`} x={c * CELL_SIZE + 1} y={7 * CELL_SIZE + 1}
        width={CELL_SIZE - 2} height={CELL_SIZE - 2} fill="#fde047" rx={2} />
    );
  }
  return cols;
}
