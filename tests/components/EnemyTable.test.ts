import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import EnemyTable from '../../src/components/EnemyTable.vue'

describe('EnemyTable', () => {
  it('EnemyTable shall have exactly the columns 魚（位置） and 狀態.', () => {
    const w = mount(EnemyTable, { props: { enemies: [] } })
    expect(w.findAll('th').map((h) => h.text())).toEqual(['魚（位置）', '狀態'])
  })

  it("EnemyTable shall show a fish's position in parentheses after its id.", () => {
    const w = mount(EnemyTable, {
      props: {
        enemies: [
          { id: 'F1', phase: 'inWater', cell: 'B' },
          { id: 'F2', phase: 'pending', cell: null },
        ],
      },
    })
    expect(w.get('[data-enemy="F1"] [data-testid="fish"]').text()).toBe('F1（B）')
    expect(w.get('[data-enemy="F2"] [data-testid="fish"]').text()).toBe('F2')
  })

  it('While a fish is swimming, EnemyTable shall show its target cell in its phase cell.', () => {
    const w = mount(EnemyTable, {
      props: { enemies: [{ id: 'F1', phase: 'swimming', cell: 'C', target: 'B' }] },
    })
    expect(w.get('[data-enemy="F1"] [data-testid="phase"]').text()).toContain('B')
  })

  it("EnemyTable shall show each fish's phase label.", () => {
    const w = mount(EnemyTable, {
      props: {
        enemies: [
          { id: 'F1', phase: 'inWater', cell: 'B' },
          { id: 'F2', phase: 'pending', cell: null },
        ],
      },
    })
    expect(w.get('[data-enemy="F1"]').text()).toContain('水中')
    expect(w.get('[data-enemy="F2"]').text()).toContain('未進場')
  })

  it('While a fish is in the water, EnemyTable shall show its ticks since the last attempt out of 120.', () => {
    const w = mount(EnemyTable, {
      props: {
        enemies: [{ id: 'F1', phase: 'inWater', cell: 'B', progress: { done: 37, total: 120 } }],
      },
    })
    const phase = w.get('[data-enemy="F1"] [data-testid="phase"]').text()
    expect(phase).toBe('水中（37/120）')
  })
})
