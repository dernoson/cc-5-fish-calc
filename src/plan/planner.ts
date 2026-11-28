/**
 * Plans the places and removals of 兵 that keep every fish from reaching Y, adding as few as it can.
 * First it catches every fish in B wherever the forbidden intervals allow, then drops each catch the
 * fish do without; if that cannot be done, a beam search patches one escape at a time.
 */
import { moveOrder } from '../trace/map'
import {
  Simulation,
  runToEnd,
  LONG_HORIZON,
  type Decision,
  type Outcome,
  type PlayerAction,
} from '../sim/engine'
import { clearPlanned } from '../scenario/edit'
import type { Interval, PlayerCell, Scenario } from '../scenario/scenario'

export interface PlanOptions {
  /** Plans kept per level. */
  beamWidth?: number
  /** Ticks before an escape in which other fish's decisions are tried. */
  window?: number
  /** Give up after this many milliseconds. */
  timeLimitMs?: number
  /** Time allowed for the beam search to beat the catch-everything plan once that plan exists. */
  improveMs?: number
}

export interface PlanResult {
  /** True when no fish reaches Y with the added actions. */
  ok: boolean
  /** The actions the planner added, in the order it added them. */
  added: PlayerAction[]
  /** The input with the added actions appended to its lists. */
  scenario: Scenario
  /** The first escape left by the best plan found, when `ok` is false. */
  escape: Outcome['escape']
  /** Search effort: simulations run, levels searched, ticks simulated, milliseconds taken. */
  stats: { runs: number; levels: number; ticks: number; ms: number }
}

/** A saved simulation state, and how many of its node's added actions it already holds. */
interface Checkpoint {
  sim: Simulation
  held: number
}

interface Node {
  added: PlayerAction[]
  outcome: Outcome
  /** Decisions near the end of the run, enough to find candidates around its escape. */
  decisions: Decision[]
  noEffect: number
  /** States saved along the run; every added action past `held` is later than the saved tick. */
  checkpoints: Checkpoint[]
}

const PLAYER_CELLS: readonly PlayerCell[] = ['A', 'B', 'C']
const isPlayerCell = (c: string): c is PlayerCell => (PLAYER_CELLS as readonly string[]).includes(c)

/** How far back an escaping fish's own decisions are tried. */
const OWN_LOOKBACK = 1200
/** How far before a decision an action that sets up the cells may go. */
const SETUP_LOOKBACK = 120
/** Ticks between saved states along a run. */
const CHECKPOINT_EVERY = 960
/** Ticks past the last input a search run looks for an escape; passing plans are then rechecked longer. */
const SEARCH_HORIZON = 2400

const keyOf = (a: PlayerAction) => `${a.kind}${a.tick}${a.cell}`

/** The last tick in [lo, t] outside every span, or `null`. */
function latestAllowed(t: number, lo: number, spans: Interval[]): number | null {
  let x = t
  while (x >= lo) {
    const hit = spans.find((s) => s.from <= x && x <= s.to)
    if (!hit) return x
    x = hit.from - 1
  }
  return null
}

/** `scenario` with `added` appended and marked planned, so event indexes match the order added. */
function withActions(scenario: Scenario, added: PlayerAction[]): Scenario {
  const pick = (kind: PlayerAction['kind']) =>
    added
      .filter((a) => a.kind === kind)
      .map(({ tick, cell }) => ({ tick, cell, planned: true as const }))
  return {
    ...scenario,
    placeSoldier: [...scenario.placeSoldier, ...pick('place')],
    removeSoldier: [...scenario.removeSoldier, ...pick('remove')],
  }
}

/** True when `added` keeps every fish in, checked to the long horizon. */
function keepsAllIn(scenario: Scenario, added: PlayerAction[]): boolean {
  return (
    runToEnd(Simulation.from(withActions(scenario, added), { lazyStuck: true })).escape === null
  )
}

/**
 * Catches every fish in B: at each swim attempt from C or A, in time order, open B the tick before if
 * it holds a 兵 and place one on it at the attempt. An attempt where that is forbidden, or where the
 * fish does not end up stuck in B, is passed over. Each catch is returned as its own group of
 * actions; `null` when some fish escapes before any usable attempt.
 */
function catchAllInB(scenario: Scenario): PlayerAction[][] | null {
  const groups: PlayerAction[][] = []
  const skipped = new Set<string>()
  let lastCatch = -1
  for (let guard = 0; guard < 4 * scenario.fish.length + 10; guard++) {
    const added = groups.flat()
    const sim = Simulation.from(withActions(scenario, added), {
      recordDecisions: true,
      lazyStuck: true,
    })
    const out = runToEnd(sim)
    if (!out.escape) return groups
    const opp = sim.decisions.find(
      (d) =>
        d.kind === 'attempt' &&
        !d.stuck &&
        (d.cell === 'C' || d.cell === 'A') &&
        d.tick > lastCatch &&
        d.tick <= out.escape!.tick &&
        !skipped.has(`${d.tick}${d.fish}`),
    )
    if (!opp) return null
    skipped.add(`${opp.tick}${opp.fish}`)
    const td = opp.tick
    if (latestAllowed(td, td, scenario.forbidPlace) === null) continue

    // Does B hold a 兵 just before the attempt?
    const probe = Simulation.from(withActions(scenario, added), { lazyStuck: true })
    for (let t = probe.nextTick(); t !== null && t < td; t = probe.nextTick()) probe.step()
    const group: PlayerAction[] = []
    if (probe.cells().B.mark === 'soldier') {
      const r = latestAllowed(td - 1, Math.max(lastCatch + 1, 0), scenario.forbidRemove)
      if (r === null) continue
      group.push({ kind: 'remove', tick: r, cell: 'B' })
    }
    group.push({ kind: 'place', tick: td, cell: 'B' })

    // Check the fish really ends up stuck in B.
    const check = Simulation.from(withActions(scenario, [...added, ...group]), { lazyStuck: true })
    for (let t = check.nextTick(); t !== null && t <= td + 1; t = check.nextTick()) check.step()
    const fish = check.enemies().find((e) => e.id === opp.fish)
    if (
      !fish ||
      fish.cell !== 'B' ||
      fish.phase !== 'inWater' ||
      check.cells().B.mark !== 'soldier'
    )
      continue
    groups.push(group)
    lastCatch = td
  }
  return null
}

/** `groups` with every catch dropped that the fish turn out not to need, latest first. */
function dropUnneeded(scenario: Scenario, groups: PlayerAction[][]): PlayerAction[][] {
  let kept = [...groups]
  for (let i = kept.length - 1; i >= 0; i--) {
    const without = kept.filter((_, j) => j !== i)
    if (keepsAllIn(scenario, without.flat())) kept = without
  }
  return kept
}

/**
 * Plans the fewest added actions it can find that keep every fish in. Actions an earlier plan added
 * are dropped first, so planning again replaces them; the user's own actions are kept.
 */
export function plan(input: Scenario, options: PlanOptions = {}): PlanResult {
  const scenario = clearPlanned(input)
  const startedAt = Date.now()
  const groups = catchAllInB(scenario)
  if (!groups) return beamSearch(scenario, options)
  const added = dropUnneeded(scenario, groups).flat()
  const caught: PlanResult = {
    ok: true,
    added,
    scenario: withActions(scenario, added),
    escape: null,
    stats: { runs: 0, levels: 0, ticks: 0, ms: Date.now() - startedAt },
  }
  // Spend what is left of the improvement budget looking for a plan with fewer actions.
  const left = (options.improveMs ?? 2000) - (Date.now() - startedAt)
  if (left <= 0) return caught
  const searched = beamSearch(scenario, { ...options, timeLimitMs: left })
  return searched.ok && searched.added.length < added.length ? searched : caught
}

/** The beam search: simulate, find the first escape, try one more action near it per level. */
function beamSearch(scenario: Scenario, options: PlanOptions): PlanResult {
  const beamWidth = options.beamWidth ?? 2
  const window = options.window ?? 240
  const startedAt = Date.now()
  const deadline = startedAt + (options.timeLimitMs ?? 30000)
  const stats = { runs: 0, levels: 0, ticks: 0, ms: 0 }

  const fixedKeys = new Set([
    ...scenario.placeSoldier.map((a) => keyOf({ kind: 'place', ...a })),
    ...scenario.removeSoldier.map((a) => keyOf({ kind: 'remove', ...a })),
  ])

  const start = (added: PlayerAction[]) => {
    const sim = Simulation.from(scenario, { recordDecisions: true, lazyStuck: true })
    for (const a of added) sim.addAction(a)
    return sim
  }

  /** Runs `sim` to its end, saving a state every `CHECKPOINT_EVERY` ticks into `into`. */
  const run = (sim: Simulation, held: number, into: Checkpoint[], horizon = SEARCH_HORIZON) => {
    let last = into.length ? into[into.length - 1]!.sim.tick : sim.tick
    const from = sim.tick
    stats.runs++
    const out = runToEnd(
      sim,
      (s) => {
        if (s.tick - last < CHECKPOINT_EVERY) return
        into.push({ sim: s.clone(), held })
        last = s.tick
      },
      horizon,
    )
    stats.ticks += sim.tick - from
    return out
  }

  const rootSim = start([])
  const rootCheckpoints: Checkpoint[] = [{ sim: start([]), held: 0 }]
  const root: Node = {
    added: [],
    outcome: run(rootSim, 0, rootCheckpoints),
    decisions: rootSim.decisions,
    noEffect: rootSim.noEffect,
    checkpoints: rootCheckpoints,
  }
  /** The root's version of `extend`, needed before the search starts. */
  function extendRoot(): boolean {
    const sim = start([])
    const checkpoints: Checkpoint[] = [{ sim: start([]), held: 0 }]
    const outcome = run(sim, 0, checkpoints, LONG_HORIZON)
    root.outcome = outcome
    root.decisions = sim.decisions
    root.checkpoints = checkpoints
    return outcome.escape !== null
  }

  const done = (node: Node, ok: boolean): PlanResult => ({
    ok,
    added: node.added,
    scenario: withActions(scenario, node.added),
    escape: node.outcome.escape,
    stats: { ...stats, ms: Date.now() - startedAt },
  })
  if (!root.outcome.escape && !extendRoot()) return done(root, true)

  /** The actions worth trying against `node`'s first escape. */
  function candidates(node: Node, widen: number): PlayerAction[] {
    const { tick: T, fish } = node.outcome.escape!
    const near = node.decisions.filter(
      (d) =>
        (d.tick >= T - window * widen && d.tick <= T) ||
        (d.fish === fish && d.tick >= T - OWN_LOOKBACK * widen),
    )
    const out = new Map<string, PlayerAction>()
    const have = new Set([...fixedKeys, ...node.added.map(keyOf)])
    const offer = (kind: PlayerAction['kind'], tick: number | null, cell: PlayerCell) => {
      if (tick === null || tick < 0) return
      const a = { kind, tick, cell }
      const k = keyOf(a)
      if (!have.has(k)) out.set(k, a)
    }
    const place = (t: number, cell: PlayerCell) =>
      offer('place', latestAllowed(t, t, scenario.forbidPlace), cell)
    const setUp = (kind: PlayerAction['kind'], t: number, cell: PlayerCell) =>
      offer(
        kind,
        latestAllowed(
          t,
          t - SETUP_LOOKBACK,
          kind === 'place' ? scenario.forbidPlace : scenario.forbidRemove,
        ),
        cell,
      )
    for (const d of near) {
      if (d.stuck) continue
      if (d.kind === 'edge') {
        if (!isPlayerCell(d.cell)) continue
        setUp('place', d.tick - 1, d.cell)
        setUp('remove', d.tick - 1, d.cell)
        continue
      }
      for (const n of moveOrder(d.cell)) {
        if (!isPlayerCell(n)) continue
        place(d.tick, n)
        setUp('place', d.tick - 1, n)
        setUp('remove', d.tick - 1, n)
      }
    }
    return [...out.values()]
  }

  /** Every plan one action longer than `node` that does no worse. */
  function expand(node: Node, widen = 1): Node[] {
    const cands = candidates(node, widen)
    if (cands.length === 0) return []
    const from = Math.min(...cands.map((a) => a.tick))
    const kept = node.checkpoints.filter((c) => c.sim.tick < from)
    const cp = kept[kept.length - 1]!
    const base = cp.sim.clone()
    for (const a of node.added.slice(cp.held)) base.addAction(a)
    for (let t = base.nextTick(); t !== null && t < from; t = base.nextTick()) base.step()
    const before = [
      ...node.decisions.filter(
        (d) => d.tick <= cp.sim.tick && d.tick >= from - OWN_LOOKBACK * widen,
      ),
      ...base.decisions,
    ]
    const T = node.outcome.escape!.tick
    const held = node.added.length + 1
    const children: Node[] = []
    for (const a of cands) {
      if (a.tick <= base.tick) continue
      const sim = base.clone()
      sim.addAction(a)
      const checkpoints = [...kept]
      const outcome = run(sim, held, checkpoints)
      if (sim.noEffect > node.noEffect) continue
      if (widen === 1 && outcome.escape && outcome.escape.tick < T) continue
      children.push({
        added: [...node.added, a],
        outcome,
        decisions: [...before, ...sim.decisions],
        noEffect: sim.noEffect,
        checkpoints,
      })
    }
    return children
  }

  /**
   * Runs a plan that passed the search horizon on to the long one from its last checkpoint, recording
   * as it goes; returns true if a fish still escapes, with `node` updated to that escape.
   */
  function extend(node: Node): boolean {
    const cp = node.checkpoints[node.checkpoints.length - 1]!
    const sim = cp.sim.clone()
    for (const a of node.added.slice(cp.held)) sim.addAction(a)
    const checkpoints = [...node.checkpoints]
    const outcome = run(sim, node.added.length, checkpoints, LONG_HORIZON)
    node.outcome = outcome
    if (!outcome.escape) return false
    node.decisions = [...node.decisions.filter((d) => d.tick <= cp.sim.tick), ...sim.decisions]
    node.checkpoints = checkpoints
    return true
  }

  let beam: Node[] = [root]
  let best = root
  const maxLevels = 3 * scenario.fish.length + 10
  for (let level = 0; level < maxLevels && beam.length > 0; level++) {
    stats.levels = level + 1
    const seen = new Set<string>()
    const next: Node[] = []
    for (const widen of [1, 3]) {
      for (const node of beam) {
        for (const child of expand(node, widen)) {
          if (!child.outcome.escape && !extend(child)) return done(child, true)
          const key = child.added.map(keyOf).sort().join(' ')
          if (seen.has(key)) continue
          seen.add(key)
          next.push(child)
        }
        if (Date.now() > deadline) break
      }
      if (next.length > 0 || Date.now() > deadline) break
    }
    next.sort((x, y) => y.outcome.escape!.tick - x.outcome.escape!.tick)
    const perEscape = new Map<string, number>()
    beam = next.filter((n) => {
      const k = `${n.outcome.escape!.tick}${n.outcome.escape!.fish}`
      const c = perEscape.get(k) ?? 0
      perEscape.set(k, c + 1)
      return c < 2
    })
    beam = beam.slice(0, beamWidth)
    if (beam[0] && beam[0].outcome.escape!.tick > best.outcome.escape!.tick) best = beam[0]
    if (Date.now() > deadline) break
  }
  return done(best, false)
}
