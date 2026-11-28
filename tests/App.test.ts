import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import App from '../src/App.vue'
import { sampleTrace } from '../src/data/sample-trace'

describe('App', () => {
  it('App shall title the page 魚行 race condition 模擬.', () => {
    const w = mount(App)
    expect(w.get('h1').text()).toBe('魚行 race condition 模擬')
  })

  it("App shall show neither the trace's description nor its assumptions.", () => {
    const w = mount(App)
    expect(w.text()).not.toContain(sampleTrace.description)
    for (const a of sampleTrace.assumptions) expect(w.text()).not.toContain(a)
  })
})
