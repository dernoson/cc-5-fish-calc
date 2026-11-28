import { describe, it, expect } from 'vitest'
import { CELL_INFO, PRESET_SOLDIER, goalDistance, isWater } from '../../src/trace/map'

describe('CELL_INFO', () => {
  it('CELL_INFO shall classify D as land and every other cell as water.', () => {
    const kinds = Object.fromEntries(Object.entries(CELL_INFO).map(([id, c]) => [id, c.kind]))
    expect(kinds).toEqual({ A: 'water', B: 'water', C: 'water', D: 'land', X: 'water', Y: 'water' })
  })
})

describe('isWater', () => {
  it('isWater shall be true exactly for the cells that can carry a mark.', () => {
    expect((['A', 'B', 'C', 'D', 'X', 'Y'] as const).filter(isWater)).toEqual([
      'A',
      'B',
      'C',
      'X',
      'Y',
    ])
  })
})

describe('PRESET_SOLDIER', () => {
  it('PRESET_SOLDIER shall hold exactly X and Y.', () => {
    expect([...PRESET_SOLDIER].sort()).toEqual(['X', 'Y'])
  })
})

describe('goalDistance', () => {
  it('goalDistance shall return the Manhattan distance from a cell to Y.', () => {
    expect((['Y', 'A', 'B', 'D', 'C', 'X'] as const).map(goalDistance)).toEqual([0, 1, 2, 2, 3, 4])
  })
})
