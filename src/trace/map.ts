/** The fixed map: each cell's kind and grid position, its distance to the destination Y, and the preset 兵 cells. */
import type { CellId, CellKind, WaterCellId } from './types'

/** Kind and grid position (row 0 at the top, column 1 at the left) of every cell. */
export const CELL_INFO: Readonly<Record<CellId, { kind: CellKind; row: number; col: number }>> = {
  Y: { kind: 'water', row: 0, col: 1 },
  A: { kind: 'water', row: 1, col: 1 },
  B: { kind: 'water', row: 1, col: 2 },
  D: { kind: 'land', row: 2, col: 1 },
  C: { kind: 'water', row: 2, col: 2 },
  X: { kind: 'water', row: 2, col: 3 },
}

/** Water cells that always carry our 兵: X at the entry and Y at the destination. */
export const PRESET_SOLDIER: ReadonlySet<WaterCellId> = new Set(['X', 'Y'])

/** True for the cells that can carry a mark. */
export function isWater(cell: CellId): cell is WaterCellId {
  return CELL_INFO[cell].kind === 'water'
}

/** The Manhattan distance from `cell` to Y. */
export function goalDistance(cell: CellId): number {
  const a = CELL_INFO[cell]
  const y = CELL_INFO.Y
  return Math.abs(a.row - y.row) + Math.abs(a.col - y.col)
}
