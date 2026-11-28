/** Data shapes of a replayable trace: keyframe snapshots of the map, fish and events. */

/** A cell a fish can stand on: water cells A, B, C, X (entry), Y (destination) and land cell D. */
export type CellId = 'A' | 'B' | 'C' | 'D' | 'X' | 'Y'

/** A cell that can carry a mark; only water cells can. */
export type WaterCellId = 'A' | 'B' | 'C' | 'X' | 'Y'

/** Whether a cell is water or land. */
export type CellKind = 'water' | 'land'

/**
 * The glyph sitting on a water cell: `fish` 魚 is a fish's mark, `soldier` 兵 is ours,
 * `occupy` 占 is placed by a fish while it enters the water.
 */
export type MarkKind = 'fish' | 'soldier' | 'occupy'

/** One water cell at one tick. */
export interface CellState {
  /** `null` when the cell carries no mark. */
  mark: MarkKind | null
}

/** What a fish is doing at one tick. */
export type EnemyPhase =
  'pending' | 'walking' | 'entering' | 'inWater' | 'swimming' | 'waiting' | 'arrived'

/** One fish at one tick. */
export interface EnemyState {
  /** Stable across frames, e.g. `F1`. */
  id: string
  phase: EnemyPhase
  /** `null` before the fish enters. */
  cell: CellId | null
  /** Destination cell, present only while `swimming`: the check has passed, the 魚 not yet placed. */
  target?: WaterCellId
  /** Ticks elapsed and required, present only while `entering`. */
  progress?: { done: number; total: number }
  /** Tick of the next attempt, present only while `waiting`. */
  retryAt?: number
}

/** Something that happened at a frame's tick. */
export interface TraceEvent {
  /** A fish id, `player`, or `note` for narration. */
  actor: string
  text: string
  cell?: CellId
  /** True for a key moment: the race taking effect, a stuck fish changing, an exit from the water, a failure. */
  highlight?: boolean
}

/** Full snapshot at one tick; frames are only recorded for ticks with events. */
export interface Frame {
  tick: number
  cells: Record<WaterCellId, CellState>
  enemies: EnemyState[]
  events: TraceEvent[]
}

/** A replay, ordered by ascending tick. */
export interface Trace {
  title: string
  description: string
  /** What the trace assumes that is not yet settled; kept with the data, not shown on the page. */
  assumptions: string[]
  frames: Frame[]
}
