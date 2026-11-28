import type { CellId, CellState, EnemyState, Frame } from '../src/trace/types'

/** A frame with every cell unmarked, overridden by `cells` and `enemies`. */
export function makeFrame(
  opts: {
    tick?: number
    cells?: Partial<Record<CellId, Partial<CellState>>>
    enemies?: EnemyState[]
  } = {},
): Frame {
  const cell = (id: CellId): CellState => ({ mark: null, ...opts.cells?.[id] })
  return {
    tick: opts.tick ?? 0,
    cells: { A: cell('A'), B: cell('B'), C: cell('C') },
    enemies: opts.enemies ?? [],
    events: [],
  }
}
