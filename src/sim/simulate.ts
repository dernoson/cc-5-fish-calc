/** Runs a scenario through the fish rules and records a frame at every tick where something happens. */
import { isWater, moveOrder } from '../trace/map'
import type {
  CellId,
  EnemyPhase,
  EnemyState,
  Frame,
  MarkKind,
  Trace,
  TraceEvent,
  WaterCellId,
} from '../trace/types'
import type { Scenario } from '../scenario/scenario'

/** Ticks simulated past the last input, since stuck fish retry forever. */
export const DEFAULT_HORIZON = 600

const ENTER_TICKS = 8
const ATTEMPT_TICKS = 120
/** Ticks to walk one cell's length: 0.6 cells a second at 30 ticks a second. */
const WALK_TICKS = 50

/** A straight walk in cell units (A's top-left corner at the origin) and the cell edges it crosses. */
interface WalkPath {
  from: [number, number]
  to: [number, number]
  /** Each cell entered on the way, with the distance from `from` to its edge. */
  crossings: [CellId, number][]
}

/** From C's right edge to A's top edge: crosses into B, A and Y at edge midpoints. */
const ENTRY_WALK: WalkPath = {
  from: [2, 1.5],
  to: [0.5, 0],
  crossings: [
    ['B', 0.5 * Math.SQRT2],
    ['A', Math.SQRT2],
    ['Y', 1.5 * Math.SQRT2],
  ],
}

/** From the centre of D, where a fish lands on leaving the water, straight up to A's top edge. */
const EXIT_WALK: WalkPath = {
  from: [0.5, 1.5],
  to: [0.5, 0],
  crossings: [
    ['A', 0.5],
    ['Y', 1.5],
  ],
}

const lengthOf = (p: WalkPath) => Math.hypot(p.to[0] - p.from[0], p.to[1] - p.from[1])

/** The first whole tick at or past a crossing `distance` cells along a walk. */
const crossingTicks = (distance: number) => Math.ceil(distance * WALK_TICKS - 1e-9)

type Action =
  { kind: 'edge'; cell: CellId } | { kind: 'entered' } | { kind: 'arrive' } | { kind: 'attempt' }

interface Fish {
  id: string
  phase: EnemyPhase
  cell: CellId | null
  target?: WaterCellId
  /** Tick of the next swim attempt while in the water; kept through a swim. */
  nextAttempt: number
  /** Tick the fish started entering the water, while `entering`. */
  enteringSince: number
  /** The walk under way, its start tick, and the next crossing to reach. */
  walk?: { path: WalkPath; start: number; next: number }
  due: number | null
  action: Action | null
}

/** Simulates `scenario` until `horizon` ticks after its last input. */
export function simulate(scenario: Scenario, horizon = DEFAULT_HORIZON): Trace {
  const marks: Record<WaterCellId, MarkKind | null> = {
    A: null,
    B: null,
    C: null,
    X: 'soldier',
    Y: 'soldier',
  }
  const fish: Fish[] = scenario.fish.map((f) => ({
    id: f.id,
    phase: 'pending',
    cell: null,
    nextAttempt: 0,
    enteringSince: 0,
    due: f.enterTick,
    action: { kind: 'edge', cell: 'C' },
  }))
  /** The order fish act in within a tick: earliest entry first, ties in input order. */
  const actingOrder = scenario.fish
    .map((f, i) => ({ f: fish[i]!, enterTick: f.enterTick }))
    .sort((a, b) => a.enterTick - b.enterTick)
    .map((x) => x.f)
  /** Cells a fish has passed the swim check for but not yet reached; other fish treat them as marked. */
  const reserved = new Set<WaterCellId>()
  /** True when a fish may enter or swim into `cell`: no mark and no fish on its way there. */
  const free = (cell: WaterCellId) => marks[cell] === null && !reserved.has(cell)

  const inputTicks = [
    ...scenario.fish.map((f) => f.enterTick),
    ...scenario.placeSoldier.map((a) => a.tick),
    ...scenario.removeSoldier.map((a) => a.tick),
    ...scenario.notes.map((n) => n.tick),
  ]
  const end = (inputTicks.length ? Math.max(...inputTicks) : 0) + horizon

  const frames: Frame[] = []
  let events: TraceEvent[] = []

  const schedule = (f: Fish, due: number | null, action: Action | null) => {
    f.due = due
    f.action = action
  }

  /** Schedules the next crossing of the walk under way. */
  function walkOn(f: Fish) {
    const w = f.walk!
    const [cell, distance] = w.path.crossings[w.next++]!
    schedule(f, w.start + crossingTicks(distance), { kind: 'edge', cell })
  }

  function atEdge(f: Fish, t: number, cell: CellId) {
    const entering = f.phase === 'pending'
    if (entering) events.push({ kind: 'enter', fish: f.id })
    if (cell === 'Y') {
      f.phase = 'arrived'
      f.cell = 'Y'
      f.walk = undefined
      schedule(f, null, null)
      events.push({ kind: 'arrived', fish: f.id })
      return
    }
    f.cell = cell
    if (isWater(cell) && free(cell)) {
      marks[cell] = 'occupy'
      f.phase = 'entering'
      f.enteringSince = t
      f.walk = undefined
      schedule(f, t + ENTER_TICKS, { kind: 'entered' })
      events.push({ kind: 'enterStart', fish: f.id, cell })
      return
    }
    f.phase = 'walking'
    if (entering) f.walk = { path: ENTRY_WALK, start: t, next: 0 }
    walkOn(f)
    events.push({ kind: 'walk', fish: f.id, cell })
  }

  function entered(f: Fish, t: number) {
    const cell = f.cell as WaterCellId
    marks[cell] = 'fish'
    f.phase = 'inWater'
    f.nextAttempt = t + ATTEMPT_TICKS
    schedule(f, f.nextAttempt, { kind: 'attempt' })
    events.push({ kind: 'enterDone', fish: f.id, cell })
  }

  function attempt(f: Fish, t: number) {
    const cell = f.cell as WaterCellId
    f.nextAttempt = t + ATTEMPT_TICKS
    if (marks[cell] === 'fish') {
      for (const next of moveOrder(cell)) {
        if (isWater(next)) {
          if (!free(next)) continue
          marks[cell] = null
          reserved.add(next)
          f.phase = 'swimming'
          f.target = next
          schedule(f, t + 1, { kind: 'arrive' })
          events.push({ kind: 'swimOk', fish: f.id, from: cell, to: next })
          return
        }
        // The only land cell is D, so every exit lands at D's centre.
        marks[cell] = null
        f.phase = 'walking'
        f.cell = next
        f.walk = { path: EXIT_WALK, start: t, next: 0 }
        walkOn(f)
        events.push({ kind: 'exit', fish: f.id, from: cell, to: next })
        return
      }
    }
    f.phase = 'inWater'
    schedule(f, f.nextAttempt, { kind: 'attempt' })
    events.push({ kind: 'swimFail', fish: f.id, cell })
  }

  function arrive(f: Fish) {
    const to = f.target!
    f.cell = to
    f.target = undefined
    f.phase = 'inWater'
    schedule(f, f.nextAttempt, { kind: 'attempt' })
    reserved.delete(to)
    const marked = marks[to] === null
    if (marked) marks[to] = 'fish'
    events.push({ kind: 'swimArrive', fish: f.id, cell: to, marked })
  }

  function player(t: number) {
    scenario.placeSoldier.forEach(({ tick, cell }, index) => {
      if (tick !== t) return
      const ok = marks[cell] === null
      if (ok) marks[cell] = 'soldier'
      events.push({ kind: ok ? 'place' : 'placeInvalid', cell, index })
    })
    scenario.removeSoldier.forEach(({ tick, cell }, index) => {
      if (tick !== t) return
      const ok = marks[cell] === 'soldier'
      if (ok) marks[cell] = null
      events.push({ kind: ok ? 'remove' : 'removeInvalid', cell, index })
    })
    scenario.notes.forEach(({ tick, text }, index) => {
      if (tick === t) events.push({ kind: 'note', text, index })
    })
  }

  const snapshot = (t: number): EnemyState[] =>
    fish.map((f) => {
      const e: EnemyState = { id: f.id, phase: f.phase, cell: f.cell }
      if (f.phase === 'swimming' && f.target) e.target = f.target
      if (f.phase === 'entering') e.progress = { done: t - f.enteringSince, total: ENTER_TICKS }
      if (f.phase === 'walking' && f.walk) {
        const { path, start } = f.walk
        e.walk = { from: path.from, to: path.to, start, end: start + lengthOf(path) * WALK_TICKS }
      }
      if (f.phase === 'inWater')
        e.progress = { done: t - (f.nextAttempt - ATTEMPT_TICKS), total: ATTEMPT_TICKS }
      return e
    })

  const playerTicks = new Set([
    ...scenario.placeSoldier.map((a) => a.tick),
    ...scenario.removeSoldier.map((a) => a.tick),
    ...scenario.notes.map((n) => n.tick),
  ])

  for (;;) {
    const dues = fish.flatMap((f) => (f.due === null ? [] : [f.due]))
    const t = Math.min(...dues, ...[...playerTicks])
    if (!Number.isFinite(t) || t > end) break
    playerTicks.delete(t)
    events = []
    for (const f of actingOrder) {
      if (f.due !== t || !f.action) continue
      const action = f.action
      if (action.kind === 'edge') atEdge(f, t, action.cell)
      else if (action.kind === 'entered') entered(f, t)
      else if (action.kind === 'arrive') arrive(f)
      else attempt(f, t)
    }
    player(t)
    frames.push({
      tick: t,
      cells: {
        A: { mark: marks.A },
        B: { mark: marks.B },
        C: { mark: marks.C },
        X: { mark: marks.X },
        Y: { mark: marks.Y },
      },
      enemies: snapshot(t),
      events,
    })
  }

  return { title: '模擬', description: '', assumptions: [], frames }
}
