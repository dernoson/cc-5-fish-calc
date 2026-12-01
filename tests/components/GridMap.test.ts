import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import GridMap from '../../src/components/GridMap.vue'
import { makeFrame } from '../frame-fixture'

describe('GridMap', () => {
  it.each([
    ['fish', '魚'],
    ['soldier', '兵'],
    ['occupy', '占'],
  ] as const)(
    "GridMap shall show a cell's %s mark as its glyph %s next to the cell letter.",
    (mark, glyph) => {
      const w = mount(GridMap, { props: { frame: makeFrame({ cells: { B: { mark } } }) } })
      expect(w.get('[data-cell="B"] header [data-testid="mark"]').text()).toBe(glyph)
    },
  )

  it('GridMap shall show nothing for the mark of an unmarked cell.', () => {
    const w = mount(GridMap, { props: { frame: makeFrame() } })
    expect(w.find('[data-cell="A"] [data-testid="mark"]').exists()).toBe(false)
  })

  it("GridMap shall show neither a cell's kind nor its distance to Y as text.", () => {
    const w = mount(GridMap, { props: { frame: makeFrame() } })
    expect(w.get('[data-cell="C"]').text()).not.toMatch(/水域|陸地|距離/)
    expect(w.get('[data-cell="D"]').text()).not.toMatch(/水域|陸地|距離/)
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

  it('GridMap shall show no note for the destination or the entry.', () => {
    const frame = makeFrame({ enemies: [{ id: 'F1', phase: 'arrived', cell: 'Y' }] })
    const w = mount(GridMap, { props: { frame } })
    expect(w.text()).not.toMatch(/Y|進場|目的地/)
    expect(w.text()).not.toContain('F1')
  })

  it('GridMap shall color land cells differently from water cells.', () => {
    const w = mount(GridMap, { props: { frame: makeFrame() } })
    expect(w.get('[data-cell="D"]').attributes('data-kind')).toBe('land')
    expect(w.get('[data-cell="C"]').attributes('data-kind')).toBe('water')
  })

  it('GridMap shall show a walking fish on the land cell it stands on.', () => {
    const frame = makeFrame({ enemies: [{ id: 'F1', phase: 'walking', cell: 'D' }] })
    const w = mount(GridMap, { props: { frame } })
    expect(w.get('[data-cell="D"] [data-testid="enemy"]').text()).toContain('F1')
  })

  it('GridMap shall list the fish in the water of a cell nearest to their next attempt first, then the rest.', () => {
    const frame = makeFrame({
      enemies: [
        { id: 'F1', phase: 'walking', cell: 'B' },
        { id: 'F2', phase: 'inWater', cell: 'B', progress: { done: 30, total: 120 } },
        { id: 'F3', phase: 'inWater', cell: 'B', progress: { done: 110, total: 120 } },
        { id: 'F4', phase: 'inWater', cell: 'B', progress: { done: 70, total: 120 } },
      ],
    })
    const w = mount(GridMap, { props: { frame } })
    const ids = w
      .findAll('[data-cell="B"] [data-testid="enemy"]')
      .map((e) => e.text().split(' ')[0])
    expect(ids).toEqual(['F3', 'F4', 'F2', 'F1'])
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

  it('While a fish is in the water of a cell with no 魚, GridMap shall show no deficit warning.', () => {
    const frame = makeFrame({
      cells: { B: { mark: 'soldier' } },
      enemies: [{ id: 'F1', phase: 'inWater', cell: 'B' }],
    })
    const w = mount(GridMap, { props: { frame } })
    expect(w.get('[data-cell="B"]').text()).not.toContain('缺')
    expect(w.get('[data-cell="B"]').classes()).not.toContain('border-red-500')
  })

  it('While a fish is walking, GridMap shall draw its path through every bend and a dot at its distance along it.', () => {
    const frame = makeFrame({
      tick: 30,
      enemies: [
        {
          id: 'F4',
          phase: 'walking',
          cell: 'B',
          walk: {
            points: [
              [2, 2],
              [2, 1],
              [1, 1],
            ],
            start: 0,
            end: 40,
          },
        },
      ],
    })
    const w = mount(GridMap, { props: { frame } })
    const path = w.get('[data-testid="walk-path"]')
    expect(path.attributes('points')).toBe('2,2 2,1 1,1')
    const dot = w.get('[data-testid="walk-dot"]')
    expect([dot.attributes('cx'), dot.attributes('cy')]).toEqual(['1.5', '1'])
  })

  it('While no fish is walking, GridMap shall draw no path.', () => {
    const frame = makeFrame({ enemies: [{ id: 'F1', phase: 'inWater', cell: 'B' }] })
    const w = mount(GridMap, { props: { frame } })
    expect(w.find('[data-testid="walk-path"]').exists()).toBe(false)
  })
})
