/** The fixed map: each cell's kind and grid position, its neighbours, and the order a fish tries them. */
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

const CELLS = Object.keys(CELL_INFO) as CellId[]

/** The cells sharing an edge with `cell`. */
export function neighbors(cell: CellId): CellId[] {
  const a = CELL_INFO[cell]
  return CELLS.filter(
    (c) => Math.abs(CELL_INFO[c].row - a.row) + Math.abs(CELL_INFO[c].col - a.col) === 1,
  )
}

/** The neighbours of `cell` in the order a fish tries them: nearer to Y first, water before land. */
export function moveOrder(cell: CellId): CellId[] {
  const rank = (c: CellId) => goalDistance(c) * 2 + (isWater(c) ? 0 : 1)
  return neighbors(cell).sort((x, y) => rank(x) - rank(y))
}
