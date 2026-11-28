import type { CellState, EnemyState, Frame, WaterCellId } from '../src/trace/types'

/** A frame with every water cell unmarked, overridden by `cells` and `enemies`. */
export function makeFrame(
  opts: {
    tick?: number
    cells?: Partial<Record<WaterCellId, Partial<CellState>>>
    enemies?: EnemyState[]
  } = {},
): Frame {
  const cell = (id: WaterCellId): CellState => ({ mark: null, ...opts.cells?.[id] })
  return {
    tick: opts.tick ?? 0,
    cells: { A: cell('A'), B: cell('B'), C: cell('C'), X: cell('X'), Y: cell('Y') },
    enemies: opts.enemies ?? [],
    events: [],
  }
}
