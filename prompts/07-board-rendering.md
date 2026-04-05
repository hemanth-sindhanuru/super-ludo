# Prompt: Board Rendering

Build the Ludo board visual using SVG + CSS (no Konva needed — SVG is simpler for a static board with animated divs for pieces).

## `lib/ludo/boardHelpers.ts`
Map cell indices to pixel coordinates on a 15×15 board (CELL_SIZE = 48px, CANVAS_SIZE = 720px):
- `cellToPixel(cellIndex, color, pieceSlot): { x, y }`
  - `cellIndex = -1` → base position (4 spots per corner)
  - `cellIndex 0-51` → outer board positions
  - `cellIndex 52-57` → home column positions

## `components/board/LudoBoard.tsx`
- SVG for the static board background (15×15 grid, colored home bases, home columns, center star)
- Absolute-positioned `<div>` elements for pieces (for CSS transitions)
- Board responsively scales to fit the viewport
- Pieces animate smoothly when their cellIndex changes (`transition: left 0.3s, top 0.3s`)
- Pieces show a glow/ring when: shielded (gold glow), movable (white ring), selected (pulse)
- Props: `onPieceClick(pieceId, ownerId)`

## Board layout (15×15):
- Corners (6×6): colored home bases (green top-left, blue top-right, yellow bottom-left, red bottom-right)
- Path columns/rows 6 and 8 form the outer ring
- Home columns: colored strips going toward center
  - Red: col 7, rows 8–13
  - Blue: col 7, rows 1–6
  - Green: row 7, cols 1–6
  - Yellow: row 7, cols 8–13
- Center 2×2: finish area (split into 4 color triangles)
