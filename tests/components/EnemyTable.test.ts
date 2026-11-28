import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import EnemyTable from '../../src/components/EnemyTable.vue'

describe('EnemyTable', () => {
  it("EnemyTable shall show each enemy's phase label.", () => {
    const w = mount(EnemyTable, {
      props: {
        enemies: [
          { id: 'E1', phase: 'hidden', cell: 'B' },
          { id: 'E2', phase: 'pending', cell: null },
        ],
      },
    })
    expect(w.get('[data-enemy="E1"]').text()).toContain('隱身')
    expect(w.get('[data-enemy="E2"]').text()).toContain('未進場')
  })

  it('While an enemy is waiting, EnemyTable shall show the tick of its next attempt.', () => {
    const w = mount(EnemyTable, {
      props: { enemies: [{ id: 'E1', phase: 'waiting', cell: 'B', retryAt: 160 }] },
    })
    expect(w.get('[data-enemy="E1"]').text()).toContain('160')
  })
})
