import { describe, it, expect } from 'vitest'
import { DEFAULT_HORIZON, simulate } from '../../src/sim/simulate'
import { handScenario } from '../fixtures/hand-scenario'
import type { Scenario } from '../../src/scenario/scenario'
import type { Frame } from '../../src/trace/types'
import { handTrace } from '../fixtures/hand-trace'

/** Position, phase and marks only; the hand trace's `waiting` counts as `inWater`. */
const state = (f: {
  tick: number
  cells: Frame['cells']
  enemies: { id: string; phase: string; cell: string | null; target?: string; progress?: object }[]
}) => ({
  tick: f.tick,
  cells: f.cells,
  enemies: f.enemies.map((e) => ({
    id: e.id,
    phase: e.phase === 'waiting' ? 'inWater' : e.phase,
    cell: e.cell,
    ...(e.target ? { target: e.target } : {}),
    ...(e.phase === 'entering' ? { progress: e.progress } : {}),
  })),
})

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

const frameAt = (frames: Frame[], tick: number) => frames.find((f) => f.tick === tick)!

describe('simulate', () => {
  it("simulate shall reproduce every frame of the hand-derived trace up to the end of F1's second cycle.", () => {
    // The hand-derived trace counts every cycle as 120 ticks, so it holds until the third, 121-tick one ends.
    const before = (f: { tick: number }) => f.tick < 368
    const frames = simulate(handScenario).frames.filter(before)
    expect(frames.map(state)).toEqual(handTrace.frames.filter(before).map(state))
  })

  it('When a fish reaches the edge of an unmarked C, simulate shall place 占 and finish entering 8 ticks later.', () => {
    const { frames } = simulate(scenario({ fish: [{ id: 'F1', enterTick: 10 }] }))
    expect(frameAt(frames, 10).cells.C.mark).toBe('occupy')
    expect(frameAt(frames, 18).cells.C.mark).toBe('fish')
    expect(frameAt(frames, 18).enemies[0]).toEqual({
      id: 'F1',
      phase: 'inWater',
      cell: 'C',
      progress: { done: 0, total: 120 },
    })
  })

  it('While a fish is entering the water, simulate shall report the ticks it has spent entering so far.', () => {
    const { frames } = simulate(
      scenario({
        fish: [
          { id: 'F1', enterTick: 0 },
          { id: 'F2', enterTick: 3 },
        ],
      }),
    )
    expect(frameAt(frames, 3).enemies[0]).toMatchObject({
      phase: 'entering',
      progress: { done: 3, total: 8 },
    })
  })

  it('While a 兵 lands on the swim target in the tick of the check, simulate shall leave that target without 魚.', () => {
    const { frames } = simulate(
      scenario({ fish: [{ id: 'F1', enterTick: 0 }], placeSoldier: [{ tick: 128, cell: 'B' }] }),
    )
    expect(frameAt(frames, 128).enemies[0]).toMatchObject({ phase: 'swimming', target: 'B' })
    expect(frameAt(frames, 129).cells.B.mark).toBe('soldier')
    expect(frameAt(frames, 129).enemies[0]).toMatchObject({ phase: 'inWater', cell: 'B' })
  })

  it('If a 兵 is already on B at the swim check from C, then simulate shall start the fish leaving the water onto D.', () => {
    const { frames } = simulate(
      scenario({ fish: [{ id: 'F1', enterTick: 0 }], placeSoldier: [{ tick: 127, cell: 'B' }] }),
    )
    expect(frameAt(frames, 128).enemies[0]).toMatchObject({ id: 'F1', phase: 'exiting', cell: 'D' })
    expect(frameAt(frames, 128).cells.C.mark).toBeNull()
  })

  it('If the player places a 兵 on a cell that already has a mark, then simulate shall leave the mark unchanged.', () => {
    const { frames } = simulate(
      scenario({ fish: [{ id: 'F1', enterTick: 0 }], placeSoldier: [{ tick: 20, cell: 'C' }] }),
    )
    expect(frameAt(frames, 20).cells.C.mark).toBe('fish')
  })

  it('If the player removes a 兵 from a cell without one, then simulate shall leave the cell unchanged.', () => {
    const { frames } = simulate(
      scenario({ fish: [{ id: 'F1', enterTick: 0 }], removeSoldier: [{ tick: 20, cell: 'C' }] }),
    )
    expect(frameAt(frames, 20).cells.C.mark).toBe('fish')
  })

  it('simulate shall record no frame later than the last input tick plus the horizon.', () => {
    const { frames } = simulate(handScenario)
    const lastInput = 520
    expect(frames[frames.length - 1]!.tick).toBeLessThanOrEqual(lastInput + DEFAULT_HORIZON)
    expect(frames[frames.length - 1]!.tick).toBeGreaterThan(lastInput)
  })

  it('simulate shall keep a 兵 on X and Y in every frame.', () => {
    const { frames } = simulate(handScenario)
    expect(frames.every((f) => f.cells.X.mark === 'soldier' && f.cells.Y.mark === 'soldier')).toBe(
      true,
    )
  })

  it('When a fish leaves the water onto D, simulate shall bring it to the edge of A 25 ticks later.', () => {
    const { frames } = simulate(handScenario)
    const onD = (f: Frame) => f.enemies.find((e) => e.phase === 'walking' && e.cell === 'D')
    const exit = frames.findIndex((f) => onD(f) !== undefined)
    const id = onD(frames[exit]!)!.id
    const atA = frames.slice(exit + 1).find((f) => f.enemies.find((e) => e.id === id)?.cell === 'A')
    expect(atA!.tick).toBe(frames[exit]!.tick + 25)
  })
})

describe('simulate events', () => {
  const eventsAt = (tick: number) => frameAt(simulate(handScenario).frames, tick).events

  it('simulate shall record a passed swim check and a 兵 placed in the same tick as structured events.', () => {
    expect(eventsAt(128)).toEqual([
      { kind: 'swimOk', fish: 'F1', from: 'C', to: 'B' },
      { kind: 'place', cell: 'B', index: 0 },
    ])
  })

  it('simulate shall record a failed swim attempt with the cell the fish is stuck in.', () => {
    expect(eventsAt(248)).toEqual([{ kind: 'swimFail', fish: 'F1', cell: 'B' }])
  })

  it('simulate shall record the start and the end of leaving the water, 20 ticks apart.', () => {
    expect(eventsAt(489)).toEqual([{ kind: 'exitStart', fish: 'F1', from: 'A', to: 'D' }])
    expect(eventsAt(509)).toEqual([{ kind: 'exit', fish: 'F1', from: 'A', to: 'D' }])
  })

  it('When a fish starts leaving the water, simulate shall clear its 魚 at once and hold it on D for 20 ticks.', () => {
    const frames = simulate(handScenario).frames
    expect(frameAt(frames, 489).cells.A.mark).toBeNull()
    expect(frameAt(frames, 489).enemies.find((e) => e.id === 'F1')).toEqual({
      id: 'F1',
      phase: 'exiting',
      cell: 'D',
      progress: { done: 0, total: 20 },
    })
  })

  it('When a fish finishes leaving the water, simulate shall start its walk from the centre of D.', () => {
    const f1 = frameAt(simulate(handScenario).frames, 509).enemies.find((e) => e.id === 'F1')!
    expect(f1).toMatchObject({ phase: 'walking', cell: 'D', walk: { start: 509, end: 509 + 75 } })
  })

  it('simulate shall record a fish entering the map before what it does at the edge of C.', () => {
    expect(eventsAt(0)).toEqual([
      { kind: 'enter', fish: 'F1' },
      { kind: 'enterStart', fish: 'F1', cell: 'C' },
    ])
    expect(eventsAt(520)).toEqual([
      { kind: 'enter', fish: 'F4' },
      { kind: 'walk', fish: 'F4', cell: 'C' },
    ])
  })

  it('simulate shall record each player action with its position in the input list.', () => {
    expect(eventsAt(135)).toEqual([{ kind: 'remove', cell: 'B', index: 0 }])
    expect(eventsAt(480)).toEqual([{ kind: 'place', cell: 'B', index: 1 }])
  })

  it('simulate shall record a note at its tick, after the player actions of that tick.', () => {
    const { frames } = simulate({
      ...handScenario,
      notes: [
        { tick: 128, text: 'race 來了' },
        { tick: 1000, text: '中途' },
      ],
    })
    expect(frameAt(frames, 128).events[2]).toEqual({ kind: 'note', text: 'race 來了', index: 0 })
    expect(frameAt(frames, 1000).events).toEqual([{ kind: 'note', text: '中途', index: 1 }])
  })

  it('simulate shall record the start and the end of entering the water.', () => {
    expect(eventsAt(534)).toEqual([{ kind: 'enterStart', fish: 'F1', cell: 'A' }])
    expect(eventsAt(542)).toEqual([{ kind: 'enterDone', fish: 'F1', cell: 'A' }])
  })
})

describe('simulate fish in the water', () => {
  const fishAt = (tick: number, id: string) =>
    frameAt(simulate(handScenario).frames, tick).enemies.find((e) => e.id === id)!

  it('After a failed attempt, simulate shall keep the fish in the water with its count back at 0.', () => {
    // F1's second attempt fails at 248; its third cycle is the 121-tick one.
    expect(fishAt(248, 'F1')).toEqual({
      id: 'F1',
      phase: 'inWater',
      cell: 'B',
      progress: { done: 0, total: 121 },
    })
  })

  it('When a fish reaches its swim target, simulate shall count from the passed check a tick earlier.', () => {
    expect(fishAt(129, 'F1')).toMatchObject({ phase: 'inWater', progress: { done: 1, total: 120 } })
  })

  it('simulate shall report no fish as waiting.', () => {
    const phases = simulate(handScenario).frames.flatMap((f) => f.enemies.map((e) => e.phase))
    expect(phases).not.toContain('waiting')
  })
})

describe('simulate walking', () => {
  const frames = simulate(handScenario).frames
  const fishAt = (tick: number, id: string) =>
    frameAt(frames, tick).enemies.find((e) => e.id === id)!

  it('When a fish cannot enter C, simulate shall walk it through the bend and judge B, A and Y 52, 59 and 111 ticks later.', () => {
    expect(frameAt(frames, 572).events).toEqual([{ kind: 'walk', fish: 'F4', cell: 'B' }])
    expect(frameAt(frames, 579).events).toEqual([{ kind: 'walk', fish: 'F4', cell: 'A' }])
    expect(frameAt(frames, 631).events).toEqual([{ kind: 'arrived', fish: 'F4' }])
  })

  it('simulate shall reproduce the measured walk: F4 starts entering B at 144:26.', () => {
    const measured = scenario({
      fish: [
        { id: 'F1', enterTick: 3320 },
        { id: 'F2', enterTick: 3504 },
        { id: 'F3', enterTick: 4265 },
        { id: 'F4', enterTick: 4295 },
      ],
    })
    const frames = simulate(measured, DEFAULT_HORIZON, { ySealed: false }).frames
    const start = frames.find((f) =>
      f.events.some((e) => e.kind === 'enterStart' && e.fish === 'F4'),
    )!
    expect(start.tick).toBe(4347)
    expect(start.events).toContainEqual({ kind: 'enterStart', fish: 'F4', cell: 'B' })
  })

  it('When a fish leaves the water onto D and A has a mark, simulate shall walk it onto Y 75 ticks after it finishes leaving.', () => {
    // F3 starts leaving C at 548 and finishes at 568.
    expect(frameAt(frames, 593).events).toEqual([{ kind: 'walk', fish: 'F3', cell: 'A' }])
    expect(frameAt(frames, 643).events).toEqual([{ kind: 'arrived', fish: 'F3' }])
  })

  it("While a fish walks from C, simulate shall report its path from C's right edge to A's top edge.", () => {
    const walk = fishAt(520, 'F4').walk!
    expect(walk.points).toEqual([
      [2, 1.5],
      [1.035, 0.965],
      [0.5, 0],
    ])
    expect(walk.start).toBe(520)
    expect(walk.end).toBeCloseTo(520 + (Math.hypot(0.965, 0.535) + Math.hypot(0.535, 0.965)) * 50)
  })

  it('While a fish walks after leaving the water, simulate shall report its path straight up from the centre of D.', () => {
    const walk = fishAt(568, 'F3').walk!
    expect(walk).toEqual({
      points: [
        [0.5, 1.5],
        [0.5, 0],
      ],
      start: 568,
      end: 568 + 75,
    })
  })

  it('simulate shall report no path for a fish that is not walking.', () => {
    expect(fishAt(548, 'F1').walk).toBeUndefined()
  })
})

describe('simulate fish acting in the same tick', () => {
  const fishAt = (frames: Frame[], tick: number, id: string) =>
    frameAt(frames, tick).enemies.find((e) => e.id === id)!

  const contested = (order: 'entry' | 'reversed') => {
    const fish = [
      { id: 'F1', enterTick: 0 },
      { id: 'F2', enterTick: 241 },
    ]
    return simulate(scenario({ fish: order === 'entry' ? fish : [...fish].reverse() })).frames
  }

  it('When two fish swim to the same empty cell in one tick, simulate shall give it to the fish that entered first.', () => {
    const frames = contested('entry')
    expect(fishAt(frames, 369, 'F1')).toMatchObject({ phase: 'swimming', target: 'B' })
    expect(fishAt(frames, 369, 'F2')).toMatchObject({ phase: 'exiting', cell: 'D' })
    expect(frameAt(frames, 370).cells.B.mark).toBe('fish')
  })

  it('simulate shall order fish acting in one tick by when they entered, not by their order in the input.', () => {
    const frames = contested('reversed')
    expect(fishAt(frames, 369, 'F1')).toMatchObject({ phase: 'swimming', target: 'B' })
    expect(fishAt(frames, 369, 'F2')).toMatchObject({ phase: 'exiting', cell: 'D' })
  })

  it('When a walking fish reaches a cell another fish is swimming to in that tick, simulate shall walk it on instead of entering.', () => {
    const frames = simulate(
      scenario({
        fish: [
          { id: 'F2', enterTick: 76 },
          { id: 'F1', enterTick: 0 },
        ],
      }),
    ).frames
    expect(fishAt(frames, 128, 'F1')).toMatchObject({ phase: 'swimming', target: 'B' })
    expect(fishAt(frames, 128, 'F2')).toMatchObject({ phase: 'walking', cell: 'B' })
    expect(frameAt(frames, 129).cells.B.mark).toBe('fish')
  })

  it('While a fish swims to a cell, simulate shall still let the player put a 兵 there.', () => {
    const { frames } = simulate(
      scenario({ fish: [{ id: 'F1', enterTick: 0 }], placeSoldier: [{ tick: 128, cell: 'B' }] }),
    )
    expect(frameAt(frames, 128).cells.B.mark).toBe('soldier')
  })
})

describe('simulate attempt cycles', () => {
  const lone = (extra: Partial<Scenario> = {}) =>
    simulate(scenario({ fish: [{ id: 'F1', enterTick: 0 }], ...extra }), 2000).frames

  it('After entering the water, simulate shall attempt after 120, 240 and 361 ticks, then every 120.', () => {
    // A lone fish in C swims C -> B -> A -> B -> A ...; entry done at t=8.
    const attempts = lone()
      .filter((f) => f.events.some((e) => e.kind === 'swimOk'))
      .map((f) => f.tick)
    expect(attempts.slice(0, 5)).toEqual([128, 248, 369, 489, 609])
  })

  it('While in its third cycle, simulate shall count the fish up to 121.', () => {
    const f = lone().find((fr) => fr.tick === 249)!
    expect(f.enemies[0]!.progress).toEqual({ done: 1, total: 121 })
  })

  it('When a fish enters the water again, simulate shall count its cycles from the first again.', () => {
    // The lone fish is in A at 609 with a 兵 on B, so it leaves the water; it is back in A at 662.
    const frames = lone({
      placeSoldier: [{ tick: 600, cell: 'B' }],
      removeSoldier: [{ tick: 650, cell: 'B' }],
    })
    const acts = frames
      .filter((fr) => fr.events.some((e) => e.kind === 'swimOk' || e.kind === 'exit'))
      .map((fr) => fr.tick)
    expect(
      frames.find((fr) => fr.events.some((e) => e.kind === 'enterDone' && e.cell === 'A'))?.tick,
    ).toBe(662)
    expect(acts.filter((t) => t > 662).slice(0, 3)).toEqual([782, 902, 1023])
  })
})

describe('simulate with Y unsealed', () => {
  const lone = (ySealed: boolean) =>
    simulate(scenario({ fish: [{ id: 'F1', enterTick: 0 }] }), 600, { ySealed }).frames

  it('While Y is sealed, simulate shall keep a fish in A from swimming to Y.', () => {
    expect(frameAt(lone(true), 369).events).toContainEqual({
      kind: 'swimOk',
      fish: 'F1',
      from: 'A',
      to: 'B',
    })
  })

  it('While Y is unsealed, simulate shall let a fish in A swim to Y before any other cell.', () => {
    expect(frameAt(lone(false), 369).events).toEqual([
      { kind: 'swimOk', fish: 'F1', from: 'A', to: 'Y' },
    ])
  })

  it('When a fish swims into an unsealed Y, simulate shall count it as arrived the next tick and leave Y unmarked.', () => {
    const f = frameAt(lone(false), 370)
    expect(f.events).toEqual([{ kind: 'arrived', fish: 'F1' }])
    expect(f.enemies[0]).toEqual({ id: 'F1', phase: 'arrived', cell: 'Y' })
    expect(f.cells.Y.mark).toBeNull()
    expect(f.cells.A.mark).toBeNull()
  })

  it('While Y is unsealed, simulate shall show Y with no 兵 from the start.', () => {
    expect(lone(false)[0]!.cells.Y.mark).toBeNull()
    expect(lone(true)[0]!.cells.Y.mark).toBe('soldier')
  })

  it('While Y is unsealed, simulate shall still count a fish walking onto Y as arrived.', () => {
    // A and B hold 兵 and F1 holds C, so F2 walks the whole entry path to Y's edge.
    const frames = simulate(
      scenario({
        fish: [
          { id: 'F1', enterTick: 0 },
          { id: 'F2', enterTick: 10 },
        ],
        placeSoldier: [
          { tick: 0, cell: 'A' },
          { tick: 0, cell: 'B' },
        ],
      }),
      600,
      { ySealed: false },
    ).frames
    expect(frameAt(frames, 121).events).toContainEqual({ kind: 'arrived', fish: 'F2' })
  })
})
