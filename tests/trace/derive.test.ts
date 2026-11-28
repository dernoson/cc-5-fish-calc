import { describe, it, expect } from 'vitest'
import { enemiesIn, markDeficit } from '../../src/trace/derive'
import { makeFrame } from '../frame-fixture'

describe('enemiesIn', () => {
  it('enemiesIn shall return the enemies whose cell is the given cell, in frame order.', () => {
    const frame = makeFrame({
      enemies: [
        { id: 'F1', phase: 'inWater', cell: 'B' },
        { id: 'F2', phase: 'inWater', cell: 'C' },
        { id: 'F3', phase: 'waiting', cell: 'B', retryAt: 9 },
      ],
    })
    expect(enemiesIn(frame, 'B').map((e) => e.id)).toEqual(['F1', 'F3'])
  })

  it('enemiesIn shall include walking fish on a land cell.', () => {
    const frame = makeFrame({ enemies: [{ id: 'F1', phase: 'walking', cell: 'D' }] })
    expect(enemiesIn(frame, 'D').map((e) => e.id)).toEqual(['F1'])
  })

  it('A walking fish standing on a water cell shall not count toward markDeficit.', () => {
    const frame = makeFrame({
      cells: { C: { mark: 'soldier' } },
      enemies: [{ id: 'F1', phase: 'walking', cell: 'C' }],
    })
    expect(markDeficit(frame, 'C')).toBe(0)
  })
})

describe('markDeficit', () => {
  it('While a cell holds fish in the water and no mark, markDeficit shall return the number of those fish.', () => {
    const frame = makeFrame({
      enemies: [
        { id: 'F1', phase: 'inWater', cell: 'B' },
        { id: 'F2', phase: 'inWater', cell: 'B' },
      ],
    })
    expect(markDeficit(frame, 'B')).toBe(2)
  })

  it('A 魚 mark shall account for one fish in the water in its cell.', () => {
    const frame = makeFrame({
      cells: { B: { mark: 'fish' } },
      enemies: [
        { id: 'F1', phase: 'inWater', cell: 'B' },
        { id: 'F2', phase: 'inWater', cell: 'B' },
      ],
    })
    expect(markDeficit(frame, 'B')).toBe(1)
  })

  it('A 兵 mark shall not account for any fish in the water.', () => {
    const frame = makeFrame({
      cells: { B: { mark: 'soldier' } },
      enemies: [{ id: 'F1', phase: 'inWater', cell: 'B' }],
    })
    expect(markDeficit(frame, 'B')).toBe(1)
  })

  it('A waiting fish shall count toward markDeficit as a fish in the water.', () => {
    const frame = makeFrame({ enemies: [{ id: 'F1', phase: 'waiting', cell: 'B', retryAt: 9 }] })
    expect(markDeficit(frame, 'B')).toBe(1)
  })

  it('A fish still entering the water shall not count toward markDeficit.', () => {
    const frame = makeFrame({
      cells: { C: { mark: 'occupy' } },
      enemies: [{ id: 'F1', phase: 'entering', cell: 'C', progress: { done: 3, total: 8 } }],
    })
    expect(markDeficit(frame, 'C')).toBe(0)
  })

  it('If a cell holds a 魚 mark and no fish in the water, then markDeficit shall return 0.', () => {
    const frame = makeFrame({ cells: { A: { mark: 'fish' } } })
    expect(markDeficit(frame, 'A')).toBe(0)
  })
})
