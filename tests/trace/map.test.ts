import { describe, it, expect } from 'vitest'
import { CELL_INFO, goalDistance, isWater } from '../../src/trace/map'

describe('CELL_INFO', () => {
  it('CELL_INFO shall classify A, B, C and D as water and E and X as land.', () => {
    const kinds = Object.fromEntries(Object.entries(CELL_INFO).map(([id, c]) => [id, c.kind]))
    expect(kinds).toEqual({ A: 'water', B: 'water', C: 'water', D: 'water', E: 'land', X: 'land' })
  })
})

describe('isWater', () => {
  it('isWater shall be true exactly for the cells that can carry a mark.', () => {
    expect((['A', 'B', 'C', 'D', 'E', 'X'] as const).filter(isWater)).toEqual(['A', 'B', 'C', 'D'])
  })
})

describe('goalDistance', () => {
  it('goalDistance shall return the Manhattan distance from a cell to D.', () => {
    expect((['D', 'A', 'B', 'X', 'C', 'E'] as const).map(goalDistance)).toEqual([0, 1, 2, 2, 3, 4])
  })
})
