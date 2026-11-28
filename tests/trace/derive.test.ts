import { describe, it, expect } from 'vitest'
import { enemiesIn } from '../../src/trace/derive'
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
})
