/** Facts computed from a frame rather than stored in it. */
import type { CellId, EnemyPhase, EnemyState, Frame, WaterCellId } from './types'

const IN_WATER_PHASES: ReadonlySet<EnemyPhase> = new Set(['inWater', 'waiting'])

/** The fish whose `cell` is `cell`, in the frame's order. */
export function enemiesIn(frame: Frame, cell: CellId): EnemyState[] {
  return frame.enemies.filter((e) => e.cell === cell)
}

/** How many fish in the water of `cell` have no 魚 mark to account for them. */
export function markDeficit(frame: Frame, cell: WaterCellId): number {
  const inWater = enemiesIn(frame, cell).filter((e) => IN_WATER_PHASES.has(e.phase)).length
  const covered = frame.cells[cell].mark === 'fish' ? 1 : 0
  return Math.max(0, inWater - covered)
}
