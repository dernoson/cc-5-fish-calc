import { describe, it, expect } from 'vitest'
import { plan } from '../../src/plan/planner'
import { Simulation, runToEnd } from '../../src/sim/engine'
import { sampleScenario } from '../../src/data/sample-scenario'
import { solvableSample } from '../fixtures/solvable-sample'
import type { Interval, Scenario } from '../../src/scenario/scenario'

const scenario = (s: Partial<Scenario>): Scenario => ({
  version: 1,
  fish: [],
  placeSoldier: [],
  removeSoldier: [],
  notes: [],
  forbidPlace: [],
  forbidRemove: [],
  ...s,
})

const fish = (ticks: number[]) => ticks.map((t, i) => ({ id: `F${i + 1}`, enterTick: t }))
const inside = (tick: number, spans: Interval[]) =>
  spans.some((s) => s.from <= tick && tick <= s.to)
const keepsAllIn = (s: Scenario) => runToEnd(Simulation.from(s)).escape === null

describe('plan', () => {
  it('When no fish escapes on its own, plan shall add nothing.', () => {
    const r = plan(scenario({ fish: fish([100]) }))
    expect(r.ok).toBe(true)
    expect(r.added).toEqual([])
  })

  it('plan shall keep all five sample fish in, as the simulator confirms.', () => {
    const r = plan(solvableSample)
    expect(r.ok).toBe(true)
    expect(keepsAllIn(r.scenario)).toBe(true)
  })

  it('plan shall use no more actions than catching every fish in B would.', () => {
    const r = plan(sampleScenario)
    expect(r.added.length).toBeLessThanOrEqual(2 * sampleScenario.fish.length - 1)
  })

  it('plan shall add no place or removal inside its forbidden intervals.', () => {
    const forbidPlace = [{ from: 3400, to: 3600 }]
    const forbidRemove = [{ from: 4000, to: 4500 }]
    const r = plan({ ...sampleScenario, forbidPlace, forbidRemove })
    expect(r.ok).toBe(true)
    expect(keepsAllIn(r.scenario)).toBe(true)
    for (const a of r.added)
      expect(inside(a.tick, a.kind === 'place' ? forbidPlace : forbidRemove)).toBe(false)
  })

  it("plan shall keep the input's own actions.", () => {
    const fixed = { ...sampleScenario, placeSoldier: [{ tick: 3000, cell: 'A' as const }] }
    const r = plan({ ...fixed, removeSoldier: [{ tick: 3100, cell: 'A' as const }] })
    expect(r.scenario.placeSoldier[0]).toEqual({ tick: 3000, cell: 'A' })
    expect(r.scenario.removeSoldier[0]).toEqual({ tick: 3100, cell: 'A' })
  })

  it('If some fish cannot be kept in, then plan shall report a fish that escapes.', () => {
    const r = plan(scenario({ fish: fish([0, 0, 0, 0]) }))
    expect(r.ok).toBe(false)
    expect(r.escape).not.toBeNull()
  })

  it('plan shall keep a hundred fish in within a few seconds.', () => {
    let seed = 7
    const next = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648
    const ticks: number[] = []
    for (let t = 300, i = 0; i < 100; i++, t += 150 + Math.floor(next() * 600)) ticks.push(t)
    const s = scenario({ fish: fish(ticks) })
    const started = Date.now()
    const r = plan(s)
    const took = Date.now() - started
    expect(r.ok).toBe(true)
    expect(keepsAllIn(r.scenario)).toBe(true)
    expect(took).toBeLessThan(20000)
  }, 60000)
})
