import { describe, it, expect } from 'vitest'
import { flushPromises, mount, type VueWrapper } from '@vue/test-utils'
import ScenarioIO from '../../src/components/ScenarioIO.vue'
import { sampleScenario } from '../../src/data/sample-scenario'
import { serializeScenario } from '../../src/scenario/scenario'

async function choose(w: VueWrapper, text: string) {
  const input = w.get('input[type="file"]')
  const file = new File([text], 'in.json', { type: 'application/json' })
  Object.defineProperty(input.element, 'files', { value: [file], configurable: true })
  await input.trigger('change')
  await flushPromises()
}

describe('ScenarioIO', () => {
  it('When a valid scenario file is chosen, ScenarioIO shall emit update:scenario with it.', async () => {
    const w = mount(ScenarioIO, { props: { scenario: sampleScenario } })
    const next = { ...sampleScenario, fish: [{ id: 'G1', enterTick: 7 }] }
    await choose(w, serializeScenario(next))
    expect(w.emitted('update:scenario')).toEqual([[next]])
    expect(w.find('[data-testid="io-error"]').exists()).toBe(false)
  })

  it('If the chosen file is not a valid scenario, then ScenarioIO shall show the error and emit nothing.', async () => {
    const w = mount(ScenarioIO, { props: { scenario: sampleScenario } })
    await choose(w, '{"version": 2}')
    expect(w.emitted('update:scenario')).toBeUndefined()
    expect(w.get('[data-testid="io-error"]').text()).toContain('version')
  })

  it('ScenarioIO shall offer an import button and an export button.', () => {
    const w = mount(ScenarioIO, { props: { scenario: sampleScenario } })
    expect(w.get('[data-testid="import"]').text()).toBe('匯入')
    expect(w.get('[data-testid="export"]').text()).toBe('匯出')
  })
})
