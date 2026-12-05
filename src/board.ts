import { bingoLinePositions, type Cell } from "./lib/bingo-core";

export function cellsWithLines(cells: Cell[], open: boolean): Cell[] {
  if (!open) return cells;
  const wins = new Set(bingoLinePositions(cells));
  return cells.map((cell) => ({ ...cell, line: wins.has(cell.position) }));
}
