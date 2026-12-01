import { describe, it, expect } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import PlannerControl from '../../src/components/PlannerControl.vue'
import { sampleScenario } from '../../src/data/sample-scenario'
import { solvableSample } from '../fixtures/solvable-sample'
import type { Scenario } from '../../src/scenario/scenario'

const settle = async () => {
  await new Promise((r) => setTimeout(r, 0))
  await flushPromises()
}

describe('PlannerControl', () => {
  it('When the plan button is clicked and a plan exists, PlannerControl shall emit the planned scenario and say how many actions it added.', async () => {
    const w = mount(PlannerControl, { props: { scenario: solvableSample } })
    await w.get('[data-testid="plan"]').trigger('click')
    await settle()
    const emitted = w.emitted('update:scenario')![0]![0] as Scenario
    const added =
      emitted.placeSoldier.length +
      emitted.removeSoldier.length -
      solvableSample.placeSoldier.length -
      solvableSample.removeSoldier.length
    expect(added).toBeGreaterThan(0)
    expect(w.get('[data-testid="plan-status"]').text()).toContain(`${added}`)
  })

  it('If no plan keeps every fish in, then PlannerControl shall say which fish escapes and emit nothing.', async () => {
    const burst: Scenario = {
      ...sampleScenario,
      fish: [0, 0, 0, 0].map((t, i) => ({ id: `F${i + 1}`, enterTick: t })),
    }
    const w = mount(PlannerControl, { props: { scenario: burst } })
    await w.get('[data-testid="plan"]').trigger('click')
    await settle()
    expect(w.emitted('update:scenario')).toBeUndefined()
    expect(w.get('[data-testid="plan-status"]').text()).toMatch(/F\d/)
  })
})
