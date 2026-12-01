/**
 * The fish rules as a step-by-step simulation whose state can be copied, so a planner can branch
 * from any tick; also runs a scenario to its first escape or until its state starts repeating.
 */
import { isWater, moveOrder } from '../trace/map'
import { distanceTo, pathLength, type Point } from '../trace/polyline'
import type {
  CellId,
  CellState,
  EnemyPhase,
  EnemyState,
  MarkKind,
  TraceEvent,
  WaterCellId,
} from '../trace/types'
import type { PlayerCell, Scenario } from '../scenario/scenario'

const ENTER_TICKS = 8
/** Ticks from deciding to leave the water to starting the walk from D. */
const EXIT_TICKS = 20
export const ATTEMPT_TICKS = 120

/** Ticks of attempt cycle `k` (1-based) since the fish last entered the water: the third is one tick longer. */
export const cycleTicks = (k: number) => (k === 3 ? ATTEMPT_TICKS + 1 : ATTEMPT_TICKS)

/** The first attempt at or past `t`, stepping cycle by cycle from cycle `cycle` ending at `next`. */
function attemptFrom(cycle: number, next: number, t: number) {
  while (next < t) next += cycleTicks(++cycle)
  return { cycle, next }
}
/** Ticks to walk one cell's length: 0.6 cells a second at 30 ticks a second. */
const WALK_TICKS = 50

/** A walk's path in cell units (A's top-left corner at the origin) and the cell edges it crosses. */
interface WalkPath {
  name: string
  /** The polyline the fish follows, from where it starts walking. */
  points: Point[]
  /** Each cell entered on the way, with the distance along `points` to its edge. */
  crossings: [CellId, number][]
}

/** `points` with the distance along it to each edge, given as the cell entered and the line crossed. */
function walkPath(name: string, points: Point[], edges: [CellId, 0 | 1, number][]): WalkPath {
  return {
    name,
    points,
    crossings: edges.map(([cell, axis, value]) => [cell, distanceTo(points, axis, value)!]),
  }
}

/**
 * From C's right edge to A's top edge, bending on B's diagonal just past the corner where the four
 * cells meet; the bend is placed so the walk enters B 52 ticks after it starts, as measured.
 */
const ENTRY_WALK = walkPath(
  'entry',
  [
    [2, 1.5],
    [1.035, 0.965],
    [0.5, 0],
  ],
  [
    ['B', 1, 1],
    ['A', 0, 1],
    ['Y', 1, 0],
  ],
)

/** From the centre of D, where a fish lands on leaving the water, straight up to A's top edge. */
const EXIT_WALK = walkPath(
  'exit',
  [
    [0.5, 1.5],
    [0.5, 0],
  ],
  [
    ['A', 1, 1],
    ['Y', 1, 0],
  ],
)

/** The first whole tick at or past a crossing `distance` cells along a walk. */
const crossingTicks = (distance: number) => Math.ceil(distance * WALK_TICKS - 1e-9)

type Action =
  | { kind: 'edge'; cell: CellId }
  | { kind: 'entered' }
  | { kind: 'arrive' }
  | { kind: 'attempt' }
  | { kind: 'exited'; from: WaterCellId }

interface Fish {
  id: string
  enterTick: number
  phase: EnemyPhase
  cell: CellId | null
  target?: WaterCellId
  /** Tick of the next swim attempt while in the water; kept through a swim. */
  nextAttempt: number
  /** Which attempt cycle, counted from 1 at each entry into the water, ends at `nextAttempt`. */
  cycle: number
  /** Tick the fish started entering the water, while `entering`. */
  enteringSince: number
  /** Tick the fish started leaving the water, while `exiting`. */
  exitingSince: number
  /** The walk under way, its start tick, and the next crossing to reach. */
  walk?: { path: WalkPath; start: number; next: number }
  due: number | null
  action: Action | null
  /** Stuck in the water with no 魚 in its cell, skipped until one appears (lazy mode only). */
  dormant?: boolean
}

/** A player action the planner adds. */
export interface PlayerAction {
  kind: 'place' | 'remove'
  tick: number
  cell: PlayerCell
}

/** A fish deciding something: at a cell's edge (enter or walk on), or on a swim attempt from a cell. */
export interface Decision {
  tick: number
  fish: string
  kind: 'edge' | 'attempt'
  cell: CellId
  /** Set on an attempt from a cell without a 魚: the fish cannot move, whatever the player does. */
  stuck?: true
}

/** What the player does in one tick, with each action's position in its list. */
interface TickInputs {
  place: { cell: PlayerCell; index: number; planned: boolean }[]
  remove: { cell: PlayerCell; index: number; planned: boolean }[]
  notes: { text: string; index: number }[]
}

const emptyInputs = (): TickInputs => ({ place: [], remove: [], notes: [] })

const copyFish = (f: Fish): Fish => ({ ...f, walk: f.walk ? { ...f.walk } : undefined })

export class Simulation {
  /** The last tick processed; -1 before the first. */
  tick = -1
  /** Every fish decision since this simulation was made or cloned, when made with `recordDecisions`. */
  decisions: Decision[] = []
  /** Player actions so far that had no effect: a place on a marked cell, a removal with no 兵. */
  noEffect = 0

  private marks: Record<WaterCellId, MarkKind | null> = {
    A: null,
    B: null,
    C: null,
    X: 'soldier',
    Y: 'soldier',
  }
  /** Cells a fish has passed the swim check for but not yet reached; other fish treat them as marked. */
  private reserved = new Set<WaterCellId>()
  private fish: Fish[] = []
  /** The order fish act in within a tick: earliest entry first, ties in input order. */
  private order: number[] = []
  private inputs = new Map<number, TickInputs>()
  /** False while `inputs` and `inputTicks` are shared with the simulation this was cloned from. */
  private ownInputs = true
  /** Ticks with player inputs, ascending; `nextInput` points at the first not yet processed. */
  private inputTicks: number[] = []
  private nextInput = 0
  private placeCount = 0
  private removeCount = 0
  private recordDecisions = false
  /** Lazy mode: stuck fish skip their failing attempts until a 魚 appears in their cell. */
  private lazyStuck = false
  /** Each fish's position in `order`. */
  private orderPos: number[] = []
  /** The position in `order` being processed in the current tick. */
  private stepIndex = -1
  private events: TraceEvent[] = []

  /**
   * A simulation at its start, before any tick. With `lazyStuck` the outcome is the same, but a stuck
   * fish's repeated failing attempts are neither processed nor reported. With `ySealed: false`, Y
   * starts without its fixed 兵, so a fish in A can swim there; it arrives when it reaches Y.
   */
  static from(
    scenario: Scenario,
    options: { recordDecisions?: boolean; lazyStuck?: boolean; ySealed?: boolean } = {},
  ): Simulation {
    const sim = new Simulation()
    if (options.ySealed === false) sim.marks.Y = null
    sim.recordDecisions = options.recordDecisions ?? false
    sim.lazyStuck = options.lazyStuck ?? false
    sim.fish = scenario.fish.map((f) => ({
      id: f.id,
      enterTick: f.enterTick,
      phase: 'pending',
      cell: null,
      nextAttempt: 0,
      cycle: 0,
      enteringSince: 0,
      exitingSince: 0,
      due: f.enterTick,
      action: { kind: 'edge', cell: 'C' },
    }))
    sim.order = sim.fish
      .map((f, i) => ({ i, t: f.enterTick }))
      .sort((a, b) => a.t - b.t)
      .map((x) => x.i)
    sim.orderPos = []
    sim.order.forEach((fi, pos) => (sim.orderPos[fi] = pos))
    for (const a of scenario.placeSoldier) sim.addAction({ kind: 'place', ...a }, a.planned)
    for (const a of scenario.removeSoldier) sim.addAction({ kind: 'remove', ...a }, a.planned)
    scenario.notes.forEach(({ tick, text }, index) => sim.entry(tick).notes.push({ text, index }))
    return sim
  }

  /** An independent copy of this simulation at its current tick; its decision list starts empty. */
  clone(): Simulation {
    const c = new Simulation()
    c.tick = this.tick
    c.noEffect = this.noEffect
    c.marks = { ...this.marks }
    c.reserved = new Set(this.reserved)
    c.fish = this.fish.map(copyFish)
    c.order = this.order
    c.inputs = this.inputs
    c.inputTicks = this.inputTicks
    c.ownInputs = false
    this.ownInputs = false
    c.nextInput = this.nextInput
    c.placeCount = this.placeCount
    c.removeCount = this.removeCount
    c.recordDecisions = this.recordDecisions
    c.lazyStuck = this.lazyStuck
    c.orderPos = this.orderPos
    return c
  }

  /** Adds a player action at a tick not yet processed; its event index follows the existing ones. */
  addAction(a: PlayerAction, planned = false): void {
    if (a.tick <= this.tick) throw new Error(`action at ${a.tick} is not after tick ${this.tick}`)
    const e = this.entry(a.tick)
    if (a.kind === 'place') e.place.push({ cell: a.cell, index: this.placeCount++, planned })
    else e.remove.push({ cell: a.cell, index: this.removeCount++, planned })
  }

  /** The last tick with a player input. */
  get lastInputTick(): number {
    const lastFish = Math.max(-1, ...this.fish.map((f) => f.enterTick))
    return Math.max(lastFish, this.inputTicks[this.inputTicks.length - 1] ?? -1)
  }

  /** True once every input has been processed, so the rest of the run is fixed. */
  get inputsDone(): boolean {
    return this.nextInput >= this.inputTicks.length && this.fish.every((f) => f.phase !== 'pending')
  }

  /** The next tick at which something happens, or `null` when nothing ever will. */
  nextTick(): number | null {
    let t = this.inputTicks[this.nextInput] ?? Infinity
    for (const f of this.fish) if (f.due !== null && f.due < t) t = f.due
    return Number.isFinite(t) ? t : null
  }

  /** Processes the next tick at which something happens; returns its events, or `null` if none. */
  step(): TraceEvent[] | null {
    const t = this.nextTick()
    if (t === null) return null
    this.tick = t
    this.events = []
    for (let pos = 0; pos < this.order.length; pos++) {
      this.stepIndex = pos
      const f = this.fish[this.order[pos]!]!
      if (f.due !== t || !f.action) continue
      const action = f.action
      if (action.kind === 'edge') this.atEdge(f, t, action.cell)
      else if (action.kind === 'entered') this.entered(f, t)
      else if (action.kind === 'arrive') this.arrive(f)
      else if (action.kind === 'exited') this.exited(f, t, action.from)
      else this.attempt(f, t)
    }
    if (this.inputTicks[this.nextInput] === t) {
      this.player(this.inputs.get(t)!)
      this.nextInput++
    }
    return this.events
  }

  /** Every water cell's mark at the current tick. */
  cells(): Record<WaterCellId, CellState> {
    const m = this.marks
    return {
      A: { mark: m.A },
      B: { mark: m.B },
      C: { mark: m.C },
      X: { mark: m.X },
      Y: { mark: m.Y },
    }
  }

  /** Every fish at the current tick, in input order. */
  enemies(): EnemyState[] {
    const t = this.tick
    return this.fish.map((f) => {
      const e: EnemyState = { id: f.id, phase: f.phase, cell: f.cell }
      if (f.phase === 'swimming' && f.target) e.target = f.target
      if (f.phase === 'entering') e.progress = { done: t - f.enteringSince, total: ENTER_TICKS }
      if (f.phase === 'exiting') e.progress = { done: t - f.exitingSince, total: EXIT_TICKS }
      if (f.phase === 'walking' && f.walk) {
        const { path, start } = f.walk
        e.walk = { points: path.points, start, end: start + pathLength(path.points) * WALK_TICKS }
      }
      if (f.phase === 'inWater') {
        const { cycle, next } = f.dormant
          ? attemptFrom(f.cycle, f.nextAttempt, t + 1)
          : { cycle: f.cycle, next: f.nextAttempt }
        const total = cycleTicks(cycle)
        e.progress = { done: t - (next - total), total }
      }
      return e
    })
  }

  /** The whole state with times relative to the current tick: equal signatures behave alike from here on. */
  signature(): string {
    const t = this.tick
    const rel = (n: number | null | undefined) => (n === null || n === undefined ? '' : n - t)
    const parts = [this.marks.A, this.marks.B, this.marks.C, [...this.reserved].sort().join('')]
    for (const f of this.fish) {
      if (f.phase === 'arrived') {
        parts.push('arrived')
        continue
      }
      const a = f.action
      parts.push(
        [
          f.phase,
          f.cell,
          f.target ?? '',
          rel(f.due),
          a ? (a.kind === 'edge' ? `edge${a.cell}` : a.kind) : '',
          f.dormant
            ? `z${this.dormantClock(f)}`
            : f.phase === 'inWater' || f.phase === 'swimming'
              ? `${rel(f.nextAttempt)}c${Math.min(f.cycle, 4)}`
              : '',
          f.phase === 'entering'
            ? rel(f.enteringSince)
            : f.phase === 'exiting'
              ? rel(f.exitingSince)
              : '',
          f.walk ? `${f.walk.path.name}${f.walk.next}@${rel(f.walk.start)}` : '',
        ].join(','),
      )
    }
    return parts.join('|')
  }

  /** A dormant fish's attempt clock from now: its next attempt tick, relative, and its cycle (4 and on alike). */
  private dormantClock(f: Fish): string {
    const { cycle, next } = attemptFrom(f.cycle, f.nextAttempt, this.tick)
    return `${next - this.tick}c${Math.min(cycle, 4)}`
  }

  private entry(tick: number): TickInputs {
    if (!this.ownInputs) {
      this.inputs = new Map(this.inputs)
      this.inputTicks = [...this.inputTicks]
      this.ownInputs = true
    }
    let e = this.inputs.get(tick)
    if (!e) {
      e = emptyInputs()
      let lo = this.nextInput
      let hi = this.inputTicks.length
      while (lo < hi) {
        const mid = (lo + hi) >> 1
        if (this.inputTicks[mid]! < tick) lo = mid + 1
        else hi = mid
      }
      this.inputTicks.splice(lo, 0, tick)
    } else {
      e = { place: [...e.place], remove: [...e.remove], notes: e.notes }
    }
    this.inputs.set(tick, e)
    return e
  }

  /** True when a fish may enter or swim into `cell`: no mark and no fish on its way there. */
  private free(cell: WaterCellId): boolean {
    return this.marks[cell] === null && !this.reserved.has(cell)
  }

  private schedule(f: Fish, due: number | null, action: Action | null) {
    f.due = due
    f.action = action
  }

  private decide(f: Fish, t: number, kind: Decision['kind'], cell: CellId, stuck = false) {
    if (!this.recordDecisions) return
    this.decisions.push(
      stuck ? { tick: t, fish: f.id, kind, cell, stuck } : { tick: t, fish: f.id, kind, cell },
    )
  }

  /** Schedules the next crossing of the walk under way. */
  private walkOn(f: Fish) {
    const w = f.walk!
    const [cell, distance] = w.path.crossings[w.next++]!
    this.schedule(f, w.start + crossingTicks(distance), { kind: 'edge', cell })
  }

  private atEdge(f: Fish, t: number, cell: CellId) {
    const entering = f.phase === 'pending'
    if (entering) this.events.push({ kind: 'enter', fish: f.id })
    this.decide(f, t, 'edge', cell)
    if (cell === 'Y') {
      f.phase = 'arrived'
      f.cell = 'Y'
      f.walk = undefined
      this.schedule(f, null, null)
      this.events.push({ kind: 'arrived', fish: f.id })
      return
    }
    f.cell = cell
    if (isWater(cell) && this.free(cell)) {
      this.marks[cell] = 'occupy'
      f.phase = 'entering'
      f.enteringSince = t
      f.walk = undefined
      this.schedule(f, t + ENTER_TICKS, { kind: 'entered' })
      this.events.push({ kind: 'enterStart', fish: f.id, cell })
      return
    }
    f.phase = 'walking'
    if (entering) f.walk = { path: ENTRY_WALK, start: t, next: 0 }
    this.walkOn(f)
    this.events.push({ kind: 'walk', fish: f.id, cell })
  }

  /** Wakes the dormant fish of `cell`, which just got a 魚, onto their usual attempt ticks. */
  private wake(cell: WaterCellId, t: number) {
    if (!this.lazyStuck) return
    this.fish.forEach((f, fi) => {
      if (!f.dormant || f.cell !== cell) return
      let { cycle, next: due } = attemptFrom(f.cycle, f.nextAttempt, t)
      // Due now but already passed over this tick: it would have failed before the 魚 appeared.
      if (due === t && this.orderPos[fi]! <= this.stepIndex) due += cycleTicks(++cycle)
      f.cycle = cycle
      f.nextAttempt = due
      f.dormant = false
      this.schedule(f, due, { kind: 'attempt' })
    })
  }

  private entered(f: Fish, t: number) {
    const cell = f.cell as WaterCellId
    this.marks[cell] = 'fish'
    this.wake(cell, t)
    f.phase = 'inWater'
    f.cycle = 1
    f.nextAttempt = t + cycleTicks(1)
    this.schedule(f, f.nextAttempt, { kind: 'attempt' })
    this.events.push({ kind: 'enterDone', fish: f.id, cell })
  }

  private attempt(f: Fish, t: number) {
    const cell = f.cell as WaterCellId
    this.decide(f, t, 'attempt', cell, this.marks[cell] !== 'fish')
    f.cycle++
    f.nextAttempt = t + cycleTicks(f.cycle)
    if (this.marks[cell] === 'fish') {
      for (const next of moveOrder(cell)) {
        if (isWater(next)) {
          if (!this.free(next)) continue
          this.marks[cell] = null
          this.reserved.add(next)
          f.phase = 'swimming'
          f.target = next
          this.schedule(f, t + 1, { kind: 'arrive' })
          this.events.push({ kind: 'swimOk', fish: f.id, from: cell, to: next })
          return
        }
        // The only land cell is D, so every exit lands at D's centre, where the fish waits to walk.
        this.marks[cell] = null
        f.phase = 'exiting'
        f.cell = next
        f.exitingSince = t
        this.schedule(f, t + EXIT_TICKS, { kind: 'exited', from: cell })
        this.events.push({ kind: 'exitStart', fish: f.id, from: cell, to: next })
        return
      }
    }
    f.phase = 'inWater'
    if (this.lazyStuck && this.marks[cell] !== 'fish') {
      f.dormant = true
      this.schedule(f, null, { kind: 'attempt' })
    } else {
      this.schedule(f, f.nextAttempt, { kind: 'attempt' })
    }
    this.events.push({ kind: 'swimFail', fish: f.id, cell })
  }

  private exited(f: Fish, t: number, from: WaterCellId) {
    f.phase = 'walking'
    f.walk = { path: EXIT_WALK, start: t, next: 0 }
    this.walkOn(f)
    this.events.push({ kind: 'exit', fish: f.id, from, to: f.cell! })
  }

  private arrive(f: Fish) {
    const to = f.target!
    if (to === 'Y') {
      // Reaching an unsealed Y is reaching the goal: the fish leaves the map and Y stays free.
      this.reserved.delete(to)
      f.phase = 'arrived'
      f.cell = 'Y'
      f.target = undefined
      this.schedule(f, null, null)
      this.events.push({ kind: 'arrived', fish: f.id })
      return
    }
    f.cell = to
    f.target = undefined
    f.phase = 'inWater'
    this.schedule(f, f.nextAttempt, { kind: 'attempt' })
    this.reserved.delete(to)
    const marked = this.marks[to] === null
    if (marked) {
      this.marks[to] = 'fish'
      this.wake(to, this.tick)
    }
    this.events.push({ kind: 'swimArrive', fish: f.id, cell: to, marked })
  }

  private player(inputs: TickInputs) {
    const mark = (planned: boolean) => (planned ? { planned: true as const } : {})
    for (const { cell, index, planned } of inputs.place) {
      const ok = this.marks[cell] === null
      if (ok) this.marks[cell] = 'soldier'
      else this.noEffect++
      this.events.push({ kind: ok ? 'place' : 'placeInvalid', cell, index, ...mark(planned) })
    }
    for (const { cell, index, planned } of inputs.remove) {
      const ok = this.marks[cell] === 'soldier'
      if (ok) this.marks[cell] = null
      else this.noEffect++
      this.events.push({ kind: ok ? 'remove' : 'removeInvalid', cell, index, ...mark(planned) })
    }
    for (const { text, index } of inputs.notes) this.events.push({ kind: 'note', text, index })
  }
}

/** How a run ended: the first escape, or how it showed none would come. */
export interface Outcome {
  escape: { tick: number; fish: string } | null
  /**
   * With no escape: the tick the state repeated an earlier one after all inputs, which proves no fish
   * ever escapes; `null` when the run ended or reached its horizon without a repeat.
   */
  cycleAt: number | null
}

/** Ticks past the last input a run goes on looking for an escape or a repeat. */
export const LONG_HORIZON = 20000

/**
 * Runs `sim` on until a fish reaches Y, the state repeats after the last input, nothing is left, or
 * `horizon` ticks pass after the last input; `onStep` is called after every processed tick.
 */
export function runToEnd(
  sim: Simulation,
  onStep?: (sim: Simulation) => void,
  horizon = LONG_HORIZON,
): Outcome {
  const seen = new Set<string>()
  const limit = sim.lastInputTick + horizon
  for (;;) {
    const events = sim.step()
    if (events === null) return { escape: null, cycleAt: null }
    onStep?.(sim)
    const arrived = events.find((e) => e.kind === 'arrived')
    if (arrived && arrived.kind === 'arrived')
      return { escape: { tick: sim.tick, fish: arrived.fish }, cycleAt: null }
    if (!sim.inputsDone) continue
    const sig = sim.signature()
    if (seen.has(sig)) return { escape: null, cycleAt: sim.tick }
    seen.add(sig)
    if (sim.tick > limit) return { escape: null, cycleAt: null }
  }
}
