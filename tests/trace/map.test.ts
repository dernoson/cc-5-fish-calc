import { describe, it, expect } from 'vitest'
import { CELL_INFO, goalDistance, isWater, moveOrder, neighbors } from '../../src/trace/map'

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

describe('goalDistance', () => {
  it('goalDistance shall return the Manhattan distance from a cell to Y.', () => {
    expect((['Y', 'A', 'B', 'D', 'C', 'X'] as const).map(goalDistance)).toEqual([0, 1, 2, 2, 3, 4])
  })
})

describe('neighbors', () => {
  it('neighbors shall return the cells sharing an edge with the given cell.', () => {
    expect([...neighbors('A')].sort()).toEqual(['B', 'D', 'Y'])
    expect([...neighbors('C')].sort()).toEqual(['B', 'D', 'X'])
    expect([...neighbors('Y')]).toEqual(['A'])
  })
})

describe('moveOrder', () => {
  it('moveOrder shall sort neighbors by distance to Y, then water before land.', () => {
    expect(moveOrder('C')).toEqual(['B', 'D', 'X'])
    expect(moveOrder('A')).toEqual(['Y', 'B', 'D'])
    expect(moveOrder('B')).toEqual(['A', 'C'])
    expect(moveOrder('D')).toEqual(['A', 'C'])
  })
})
