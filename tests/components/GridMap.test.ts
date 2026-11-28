import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import GridMap from '../../src/components/GridMap.vue'
import { makeFrame } from '../frame-fixture'

describe('GridMap', () => {
  it.each([
    ['fish', '魚'],
    ['soldier', '兵'],
    ['occupy', '占'],
  ] as const)('GridMap shall label a cell carrying a %s mark with its glyph %s.', (mark, glyph) => {
    const w = mount(GridMap, { props: { frame: makeFrame({ cells: { B: { mark } } }) } })
    expect(w.get('[data-cell="B"] [data-testid="mark"]').text()).toContain(glyph)
  })

  it('GridMap shall label a cell carrying no mark as 無標號.', () => {
    const w = mount(GridMap, { props: { frame: makeFrame() } })
    expect(w.get('[data-cell="A"] [data-testid="mark"]').text()).toBe('無標號')
  })

  it('GridMap shall show the exit cell above A carrying a fixed 兵 mark.', () => {
    const w = mount(GridMap, { props: { frame: makeFrame() } })
    expect(w.get('[data-testid="exit-cell"]').text()).toContain('兵')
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

  it('While a cell has a mark deficit, GridMap shall show the deficit count in that cell.', () => {
    const frame = makeFrame({
      cells: { B: { mark: 'soldier' } },
      enemies: [{ id: 'E1', phase: 'hidden', cell: 'B' }],
    })
    const w = mount(GridMap, { props: { frame } })
    expect(w.get('[data-cell="B"] [data-testid="deficit"]').text()).toContain('1')
    expect(w.find('[data-cell="C"] [data-testid="deficit"]').exists()).toBe(false)
  })
})
