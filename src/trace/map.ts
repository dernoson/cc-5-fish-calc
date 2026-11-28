/** The fixed map: each cell's kind and grid position, and its distance to the destination D. */
import type { CellId, CellKind, WaterCellId } from './types'

/** Kind and grid position (row 0 at the top, column 1 at the left) of every cell. */
export const CELL_INFO: Readonly<Record<CellId, { kind: CellKind; row: number; col: number }>> = {
  D: { kind: 'water', row: 0, col: 1 },
  A: { kind: 'water', row: 1, col: 1 },
  B: { kind: 'water', row: 1, col: 2 },
  X: { kind: 'land', row: 2, col: 1 },
  C: { kind: 'water', row: 2, col: 2 },
  E: { kind: 'land', row: 2, col: 3 },
}

/** True for the cells that can carry a mark. */
export function isWater(cell: CellId): cell is WaterCellId {
  return CELL_INFO[cell].kind === 'water'
}

/** The Manhattan distance from `cell` to D. */
export function goalDistance(cell: CellId): number {
  const a = CELL_INFO[cell]
  const d = CELL_INFO.D
  return Math.abs(a.row - d.row) + Math.abs(a.col - d.col)
}
