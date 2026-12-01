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
  'pending' | 'walking' | 'entering' | 'inWater' | 'swimming' | 'exiting' | 'arrived'

/** One fish at one tick. */
export interface EnemyState {
  /** Stable across frames, e.g. `F1`. */
  id: string
  phase: EnemyPhase
  /** `null` before the fish enters. */
  cell: CellId | null
  /** Destination cell, present only while `swimming`: the check has passed, the 魚 not yet placed. */
  target?: WaterCellId
  /**
   * Ticks elapsed and required: of entering the water (out of 8) while `entering`,
   * or since the last swim attempt (out of the current cycle, 120 or 121 ticks) while `inWater`.
   */
  progress?: { done: number; total: number }
  /**
   * The polyline a `walking` fish follows, in cell units with A's top-left corner at (0, 0), and
   * the ticks it leaves the first point and would reach the last.
   */
  walk?: { points: [number, number][]; start: number; end: number }
}

/** Something that happened at a frame's tick. */
export type TraceEvent =
  /** A fish starts or finishes entering the water, fails a swim attempt, or walks onto a cell. */
  | { kind: 'enterStart' | 'enterDone' | 'swimFail' | 'walk'; fish: string; cell: CellId }
  /** A swim check passes, or a fish leaves the water onto land. */
  | { kind: 'swimOk' | 'exitStart' | 'exit'; fish: string; from: CellId; to: CellId }
  /** A swimming fish reaches its target; `marked` is false when another mark got there first. */
  | { kind: 'swimArrive'; fish: string; cell: CellId; marked: boolean }
  /** A fish reaches the edge of C, or reaches Y: a failure. */
  | { kind: 'enter' | 'arrived'; fish: string }
  /** A player action, or one that had no effect; `index` is its position in the input list. */
  | {
      kind: 'place' | 'remove' | 'placeInvalid' | 'removeInvalid'
      cell: WaterCellId
      index: number
      /** Set when the planner added the action. */
      planned?: true
    }
  /** A note from the input; `index` is its position in the input's notes. */
  | { kind: 'note'; text: string; index: number }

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
