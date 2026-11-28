import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import EnemyTable from '../../src/components/EnemyTable.vue'

describe('EnemyTable', () => {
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

  it('While a fish is waiting, EnemyTable shall show the tick of its next attempt in its phase cell.', () => {
    const w = mount(EnemyTable, {
      props: { enemies: [{ id: 'F1', phase: 'waiting', cell: 'B', retryAt: 160 }] },
    })
    const phase = w.get('[data-enemy="F1"] [data-testid="phase"]').text()
    expect(phase).toContain('等待重試')
    expect(phase).toContain('160')
  })
})
