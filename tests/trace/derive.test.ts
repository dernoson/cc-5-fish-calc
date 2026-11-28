import { describe, it, expect } from 'vitest'
import { enemiesIn, markDeficit } from '../../src/trace/derive'
import { makeFrame } from '../frame-fixture'

describe('enemiesIn', () => {
  it('enemiesIn shall return the enemies whose cell is the given cell, in frame order.', () => {
    const frame = makeFrame({
      enemies: [
        { id: 'E1', phase: 'hidden', cell: 'B' },
        { id: 'E2', phase: 'hidden', cell: 'C' },
        { id: 'E3', phase: 'waiting', cell: 'B', retryAt: 9 },
      ],
    })
    expect(enemiesIn(frame, 'B').map((e) => e.id)).toEqual(['E1', 'E3'])
  })
})

describe('markDeficit', () => {
  it('While a cell holds hidden enemies and no mark, markDeficit shall return the number of those enemies.', () => {
    const frame = makeFrame({
      enemies: [
        { id: 'E1', phase: 'hidden', cell: 'B' },
        { id: 'E2', phase: 'hidden', cell: 'B' },
      ],
    })
    expect(markDeficit(frame, 'B')).toBe(2)
  })

  it('An enemy mark shall account for one hidden enemy in its cell.', () => {
    const frame = makeFrame({
      cells: { B: { mark: 'enemy' } },
      enemies: [
        { id: 'E1', phase: 'hidden', cell: 'B' },
        { id: 'E2', phase: 'hidden', cell: 'B' },
      ],
    })
    expect(markDeficit(frame, 'B')).toBe(1)
  })

  it('A player mark shall not account for any hidden enemy.', () => {
    const frame = makeFrame({
      cells: { B: { mark: 'player' } },
      enemies: [{ id: 'E1', phase: 'hidden', cell: 'B' }],
    })
    expect(markDeficit(frame, 'B')).toBe(1)
  })

  it('A waiting enemy shall count toward markDeficit as a hidden enemy.', () => {
    const frame = makeFrame({ enemies: [{ id: 'E1', phase: 'waiting', cell: 'B', retryAt: 9 }] })
    expect(markDeficit(frame, 'B')).toBe(1)
  })

  it('A stealthing enemy shall not count toward markDeficit.', () => {
    const frame = makeFrame({
      cells: { C: { locked: true } },
      enemies: [{ id: 'E1', phase: 'stealthing', cell: 'C', progress: { done: 3, total: 8 } }],
    })
    expect(markDeficit(frame, 'C')).toBe(0)
  })

  it('If a cell holds an enemy mark and no hidden enemy, then markDeficit shall return 0.', () => {
    const frame = makeFrame({ cells: { A: { mark: 'enemy' } } })
    expect(markDeficit(frame, 'A')).toBe(0)
  })
})
