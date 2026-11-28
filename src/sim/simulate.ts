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
const WALK_TICKS = 18
/** From the centre of a land cell to the edge of the next: half a cell. */
const HALF_WALK_TICKS = WALK_TICKS / 2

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

  function atEdge(f: Fish, t: number, cell: CellId) {
    if (f.phase === 'pending') events.push({ kind: 'enter', fish: f.id })
    if (cell === 'Y') {
      f.phase = 'arrived'
      f.cell = 'Y'
      schedule(f, null, null)
      events.push({ kind: 'arrived', fish: f.id })
      return
    }
    f.cell = cell
    if (isWater(cell) && marks[cell] === null) {
      marks[cell] = 'occupy'
      f.phase = 'entering'
      f.enteringSince = t
      schedule(f, t + ENTER_TICKS, { kind: 'entered' })
      events.push({ kind: 'enterStart', fish: f.id, cell })
      return
    }
    f.phase = 'walking'
    schedule(f, t + WALK_TICKS, { kind: 'edge', cell: moveOrder(cell)[0]! })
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
          if (marks[next] !== null) continue
          marks[cell] = null
          f.phase = 'swimming'
          f.target = next
          schedule(f, t + 1, { kind: 'arrive' })
          events.push({ kind: 'swimOk', fish: f.id, from: cell, to: next })
          return
        }
        marks[cell] = null
        f.phase = 'walking'
        f.cell = next
        schedule(f, t + HALF_WALK_TICKS, { kind: 'edge', cell: moveOrder(next)[0]! })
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
    for (const f of fish) {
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
