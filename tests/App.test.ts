import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import App from '../src/App.vue'

describe('App', () => {
  it('App shall title the page 魚行 race condition 模擬.', () => {
    const w = mount(App)
    expect(w.get('h1').text()).toBe('魚行 race condition 模擬')
  })

  it('App shall open on the replay of the sample scenario.', () => {
    const w = mount(App)
    expect(w.get('[data-testid="tick"]').text()).toContain('0')
    expect(w.findAll('[data-enemy]').map((r) => r.attributes('data-enemy'))).toEqual([
      'F1',
      'F2',
      'F3',
      'F4',
      'F5',
    ])
  })
})

describe('App editing', () => {
  it("When a fish's entry is deleted, App shall replay without that fish.", async () => {
    const w = mount(App)
    const entry = w.findAll('[data-testid="event"]').find((r) => r.text().includes('F5 進場'))!
    await entry.get('[data-testid="delete"]').trigger('click')
    expect(w.findAll('[data-enemy]').map((r) => r.attributes('data-enemy'))).toEqual([
      'F1',
      'F2',
      'F3',
      'F4',
    ])
  })
})

describe('App tour', () => {
  it('When the tutorial button is clicked, App shall start the guided tour.', async () => {
    const w = mount(App, { attachTo: document.body })
    expect(w.get('[data-testid="tour-start"]').text()).toBe('使用教學')
    await w.get('[data-testid="tour-start"]').trigger('click')
    expect(document.querySelector('[data-testid="tour-card"]')).not.toBeNull()
    w.unmount()
  })
})

describe('App Y seal switch', () => {
  it('App shall open with Y sealed.', () => {
    const w = mount(App)
    expect((w.get('[data-testid="y-sealed"]').element as HTMLInputElement).checked).toBe(true)
  })

  it('When the Y switch is turned off, App shall replay with fish in A swimming to Y.', async () => {
    const w = mount(App)
    const swimsToY = () =>
      w.findAll('[data-testid="event"]').filter((r) => r.text().includes('-> Y)')).length
    expect(swimsToY()).toBe(0)
    await w.get('[data-testid="y-sealed"]').setValue(false)
    expect(swimsToY()).toBeGreaterThan(0)
    expect(w.get('[data-testid="y-unsealed-note"]').text()).toContain('自動規劃')
  })
})
