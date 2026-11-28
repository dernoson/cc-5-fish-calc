/** Facts computed from a frame rather than stored in it. */
import type { CellId, EnemyState, Frame } from './types'

/** The fish whose `cell` is `cell`, in the frame's order. */
export function enemiesIn(frame: Frame, cell: CellId): EnemyState[] {
  return frame.enemies.filter((e) => e.cell === cell)
}
