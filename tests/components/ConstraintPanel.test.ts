import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import ConstraintPanel from '../../src/components/ConstraintPanel.vue'
import { sampleScenario } from '../../src/data/sample-scenario'
import type { Scenario } from '../../src/scenario/scenario'

const noLimits: Scenario = { ...sampleScenario, forbidPlace: [], forbidRemove: [] }

const withLimits: Scenario = {
  ...sampleScenario,
  forbidPlace: [{ from: 5200, to: 5400 }],
  forbidRemove: [{ from: 5500, to: 5700 }],
}

describe('ConstraintPanel', () => {
  it('ConstraintPanel shall list each forbidden interval with its kind and its times as seconds:ticks.', () => {
    const w = mount(ConstraintPanel, { props: { scenario: withLimits } })
    expect(w.findAll('[data-testid="limit"]').map((r) => r.text())).toEqual([
      expect.stringMatching(/禁止下兵.*173:09.*179:29/),
      expect.stringMatching(/禁止抽兵.*183:09.*189:29/),
    ])
  })

  it('When delete is clicked on an interval, ConstraintPanel shall emit the scenario without it.', async () => {
    const w = mount(ConstraintPanel, { props: { scenario: withLimits } })
    await w.findAll('[data-testid="limit-delete"]')[1]!.trigger('click')
    const s = w.emitted('update:scenario')![0]![0] as Scenario
    expect(s.forbidRemove).toEqual([])
    expect(s.forbidPlace).toEqual(withLimits.forbidPlace)
  })

  it('When an interval is added, ConstraintPanel shall emit the scenario with it, reading seconds:ticks.', async () => {
    const w = mount(ConstraintPanel, { props: { scenario: noLimits } })
    await w.get('[data-testid="limit-kind"]').setValue('remove')
    await w.get('[data-testid="limit-from"]').setValue('100:00')
    await w.get('[data-testid="limit-to"]').setValue('3100')
    await w.get('[data-testid="limit-add"]').trigger('click')
    const s = w.emitted('update:scenario')![0]![0] as Scenario
    expect(s.forbidRemove).toEqual([{ from: 3001, to: 3100 }])
  })

  it('While the end is before the start, ConstraintPanel shall disable adding the interval.', async () => {
    const w = mount(ConstraintPanel, { props: { scenario: sampleScenario } })
    await w.get('[data-testid="limit-from"]').setValue('200')
    await w.get('[data-testid="limit-to"]').setValue('100')
    expect(w.get('[data-testid="limit-add"]').attributes('disabled')).toBeDefined()
  })

  it('When there are no intervals, ConstraintPanel shall say so.', () => {
    const w = mount(ConstraintPanel, { props: { scenario: noLimits } })
    expect(w.text()).toContain('沒有限制')
  })
})
