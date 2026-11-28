import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import GridMap from '../../src/components/GridMap.vue'
import { makeFrame } from '../frame-fixture'

describe('GridMap', () => {
  it('GridMap shall label a cell carrying an enemy mark as 敵人標號.', () => {
    const w = mount(GridMap, { props: { frame: makeFrame({ cells: { C: { mark: 'enemy' } } }) } })
    expect(w.get('[data-cell="C"] [data-testid="mark"]').text()).toBe('敵人標號')
  })

  it('GridMap shall label a cell carrying a player mark as 玩家標號.', () => {
    const w = mount(GridMap, { props: { frame: makeFrame({ cells: { B: { mark: 'player' } } }) } })
    expect(w.get('[data-cell="B"] [data-testid="mark"]').text()).toBe('玩家標號')
  })

  it('GridMap shall show each enemy inside the cell it occupies.', () => {
    const frame = makeFrame({
      enemies: [
        { id: 'E1', phase: 'hidden', cell: 'B' },
        { id: 'E2', phase: 'pending', cell: null },
      ],
    })
    const w = mount(GridMap, { props: { frame } })
    expect(w.findAll('[data-cell="B"] [data-testid="enemy"]').map((e) => e.text())).toEqual([
      expect.stringContaining('E1'),
    ])
    expect(w.text()).not.toContain('E2')
  })

  it('While a cell is locked, GridMap shall show a lock indicator in that cell.', () => {
    const w = mount(GridMap, { props: { frame: makeFrame({ cells: { C: { locked: true } } }) } })
    expect(w.find('[data-cell="C"] [data-testid="lock"]').exists()).toBe(true)
    expect(w.find('[data-cell="B"] [data-testid="lock"]').exists()).toBe(false)
  })

  it('While a cell has a mark deficit, GridMap shall show the deficit count in that cell.', () => {
    const frame = makeFrame({
      cells: { B: { mark: 'player' } },
      enemies: [{ id: 'E1', phase: 'hidden', cell: 'B' }],
    })
    const w = mount(GridMap, { props: { frame } })
    expect(w.get('[data-cell="B"] [data-testid="deficit"]').text()).toContain('1')
    expect(w.find('[data-cell="C"] [data-testid="deficit"]').exists()).toBe(false)
  })
})
