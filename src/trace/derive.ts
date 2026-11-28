/** Facts computed from a frame rather than stored in it. */
import type { CellId, EnemyPhase, EnemyState, Frame } from './types'

const HIDDEN_PHASES: ReadonlySet<EnemyPhase> = new Set(['hidden', 'waiting'])

/** The enemies whose `cell` is `cell`, in the frame's order. */
export function enemiesIn(frame: Frame, cell: CellId): EnemyState[] {
  return frame.enemies.filter((e) => e.cell === cell)
}

/** How many hidden enemies in `cell` have no enemy mark to account for them. */
export function markDeficit(frame: Frame, cell: CellId): number {
  const hidden = enemiesIn(frame, cell).filter((e) => HIDDEN_PHASES.has(e.phase)).length
  const covered = frame.cells[cell].mark === 'enemy' ? 1 : 0
  return Math.max(0, hidden - covered)
}
