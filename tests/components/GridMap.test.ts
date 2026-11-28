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

  it('GridMap shall render exactly the cells A, B, C and D.', () => {
    const w = mount(GridMap, { props: { frame: makeFrame() } })
    expect(
      w
        .findAll('[data-cell]')
        .map((c) => c.attributes('data-cell'))
        .sort(),
    ).toEqual(['A', 'B', 'C', 'D'])
  })

  it('GridMap shall show no mark on a land cell.', () => {
    const w = mount(GridMap, { props: { frame: makeFrame() } })
    expect(w.find('[data-cell="D"] [data-testid="mark"]').exists()).toBe(false)
  })

  it('GridMap shall note above A that Y holds a fixed 兵 and reaching it is a failure.', () => {
    const w = mount(GridMap, { props: { frame: makeFrame() } })
    const goal = w.get('[data-testid="goal"]').text()
    expect(goal).toContain('Y')
    expect(goal).toContain('兵')
    expect(goal).toContain('失敗')
  })

  it('GridMap shall list the fish that have reached Y in the note above A.', () => {
    const frame = makeFrame({
      enemies: [
        { id: 'F1', phase: 'arrived', cell: 'Y' },
        { id: 'F2', phase: 'inWater', cell: 'A' },
      ],
    })
    const w = mount(GridMap, { props: { frame } })
    expect(w.findAll('[data-testid="arrived"]').map((e) => e.text())).toEqual(['F1'])
  })

  it('GridMap shall mark the entry beside C.', () => {
    const w = mount(GridMap, { props: { frame: makeFrame() } })
    expect(w.get('[data-testid="entry"]').text()).toContain('進場')
  })

  it('GridMap shall color land cells differently from water cells.', () => {
    const w = mount(GridMap, { props: { frame: makeFrame() } })
    expect(w.get('[data-cell="D"]').attributes('data-kind')).toBe('land')
    expect(w.get('[data-cell="C"]').attributes('data-kind')).toBe('water')
  })

  it("GridMap shall show each cell's distance to Y.", () => {
    const w = mount(GridMap, { props: { frame: makeFrame() } })
    expect(w.get('[data-cell="C"] [data-testid="distance"]').text()).toContain('3')
    expect(w.get('[data-cell="D"] [data-testid="distance"]').text()).toContain('2')
  })

  it('GridMap shall show a walking fish on the land cell it stands on.', () => {
    const frame = makeFrame({ enemies: [{ id: 'F1', phase: 'walking', cell: 'D' }] })
    const w = mount(GridMap, { props: { frame } })
    expect(w.get('[data-cell="D"] [data-testid="enemy"]').text()).toContain('F1')
  })

  it('GridMap shall show each fish inside the cell it occupies.', () => {
    const frame = makeFrame({
      enemies: [
        { id: 'F1', phase: 'inWater', cell: 'B' },
        { id: 'F2', phase: 'pending', cell: null },
      ],
    })
    const w = mount(GridMap, { props: { frame } })
    expect(w.findAll('[data-cell="B"] [data-testid="enemy"]').map((e) => e.text())).toEqual([
      expect.stringContaining('F1'),
    ])
    expect(w.text()).not.toContain('F2')
  })

  it('While a cell has a mark deficit, GridMap shall show the deficit count in that cell.', () => {
    const frame = makeFrame({
      cells: { B: { mark: 'soldier' } },
      enemies: [{ id: 'F1', phase: 'inWater', cell: 'B' }],
    })
    const w = mount(GridMap, { props: { frame } })
    expect(w.get('[data-cell="B"] [data-testid="deficit"]').text()).toContain('1')
    expect(w.find('[data-cell="C"] [data-testid="deficit"]').exists()).toBe(false)
  })
})
