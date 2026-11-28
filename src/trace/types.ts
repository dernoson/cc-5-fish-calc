/** Data shapes of a replayable trace: keyframe snapshots of the map, enemies and events. */

/** A walkable cell of the map; X is a wall and never appears. */
export type CellId = 'A' | 'B' | 'C'

/** Whose mark sits on a cell. */
export type MarkKind = 'enemy' | 'player'

/** One cell at one tick. */
export interface CellState {
  /** `null` when the cell carries no mark. */
  mark: MarkKind | null
  /** True while an enemy holds the cell during its stealth wind-up. */
  locked: boolean
}

/** What an enemy is doing at one tick. */
export type EnemyPhase =
  'pending' | 'walking' | 'stealthing' | 'hidden' | 'shuttling' | 'waiting' | 'exited'

/** One enemy at one tick. */
export interface EnemyState {
  /** Stable across frames, e.g. `E1`. */
  id: string
  phase: EnemyPhase
  /** `null` before the enemy enters and after it leaves. */
  cell: CellId | null
  /** Destination cell, present only while `shuttling`. */
  target?: CellId
  /** Ticks elapsed and required, present only while `stealthing`. */
  progress?: { done: number; total: number }
  /** Tick of the next shuttle attempt, present only while `waiting`. */
  retryAt?: number
}

/** Something that happened at a frame's tick. */
export interface TraceEvent {
  /** An enemy id, `player`, or `note` for narration. */
  actor: string
  text: string
  cell?: CellId
  /** True for the moment the race condition takes effect. */
  highlight?: boolean
}

/** Full snapshot at one tick; frames are only recorded for ticks with events. */
export interface Frame {
  tick: number
  cells: Record<CellId, CellState>
  enemies: EnemyState[]
  events: TraceEvent[]
}

/** A replay, ordered by ascending tick. */
export interface Trace {
  title: string
  description: string
  /** Model assumptions the trace makes that are not yet settled. */
  assumptions: string[]
  frames: Frame[]
}

/** Every cell in path order, from entry to exit. */
export const CELL_PATH: readonly CellId[] = ['C', 'B', 'A']
