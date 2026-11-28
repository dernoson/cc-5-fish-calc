import { describe, it, expect } from 'vitest'
import { Simulation, runToEnd } from '../../src/sim/engine'
import { sampleScenario } from '../../src/data/sample-scenario'
import type { Scenario } from '../../src/scenario/scenario'
import { handScenario } from '../fixtures/hand-scenario'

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

/** The B-prison plan for the five default fish, which keeps every fish in. */
const prisonPlan: Scenario = {
  ...sampleScenario,
  placeSoldier: sampleScenario.fish.map((f) => ({ tick: f.enterTick + 128, cell: 'B' as const })),
  removeSoldier: sampleScenario.fish
    .slice(1)
    .map((f) => ({ tick: f.enterTick + 127, cell: 'B' as const })),
}

describe('runToEnd', () => {
  it('runToEnd shall report the first fish to reach Y and the tick it does.', () => {
    const out = runToEnd(Simulation.from(handScenario))
    expect(out.escape).toEqual({ tick: 623, fish: 'F3' })
  })

  it('When no fish escapes, runToEnd shall stop once the state repeats after the last input.', () => {
    const out = runToEnd(Simulation.from(prisonPlan))
    expect(out.escape).toBeNull()
    expect(out.cycleAt).not.toBeNull()
    expect(out.cycleAt!).toBeGreaterThan(6785)
  })

  it('When there are no fish, runToEnd shall report no escape.', () => {
    expect(runToEnd(Simulation.from(scenario({}))).escape).toBeNull()
  })
})

describe('Simulation', () => {
  it('A clone shall run on without changing the simulation it was taken from.', () => {
    const a = Simulation.from(handScenario)
    while (a.tick < 300) a.step()
    const at = a.tick
    const b = a.clone()
    runToEnd(b)
    expect(a.tick).toBe(at)
    expect(runToEnd(a).escape).toEqual({ tick: 623, fish: 'F3' })
  })

  it('An action added to a clone shall apply to that clone only.', () => {
    const a = Simulation.from(sampleScenario)
    const b = a.clone()
    b.addAction({ kind: 'place', tick: 3285 + 128, cell: 'B' })
    expect(runToEnd(a).escape).not.toBeNull()
    const capturedFirst = runToEnd(b)
    expect(capturedFirst.escape?.fish).not.toBe('F1')
  })

  it('When recording, Simulation shall mark an attempt from a cell without a 魚 as stuck.', () => {
    const sim = Simulation.from(handScenario, { recordDecisions: true })
    while (sim.tick < 248) sim.step()
    expect(sim.decisions.at(-1)).toEqual({
      tick: 248,
      fish: 'F1',
      kind: 'attempt',
      cell: 'B',
      stuck: true,
    })
  })

  it('When recording, Simulation shall list each fish decision with its tick and cell.', () => {
    const sim = Simulation.from(handScenario, { recordDecisions: true })
    while (sim.tick < 130) sim.step()
    expect(sim.decisions.slice(0, 2)).toEqual([
      { tick: 0, fish: 'F1', kind: 'edge', cell: 'C' },
      { tick: 128, fish: 'F1', kind: 'attempt', cell: 'C' },
    ])
  })
})

describe('lazy stuck fish', () => {
  it('With lazy stuck fish, runToEnd shall find the same first escape as without, on random inputs.', () => {
    let seed = 11
    const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648
    const cells = ['A', 'B', 'C'] as const
    for (let round = 0; round < 40; round++) {
      const ticks: number[] = []
      for (let t = 100, i = 0; i < 12; i++, t += 120 + Math.floor(rnd() * 500)) ticks.push(t)
      const last = ticks[ticks.length - 1]!
      const act = () =>
        Array.from({ length: 10 }, () => ({
          tick: Math.floor(rnd() * last),
          cell: cells[Math.floor(rnd() * 3)]!,
        }))
      const s = scenario({
        fish: ticks.map((t, i) => ({ id: `F${i + 1}`, enterTick: t })),
        placeSoldier: act(),
        removeSoldier: act(),
      })
      const eager = runToEnd(Simulation.from(s), undefined, 3000)
      const lazy = runToEnd(Simulation.from(s, { lazyStuck: true }), undefined, 3000)
      expect(lazy.escape).toEqual(eager.escape)
    }
  })
})
