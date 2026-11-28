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
    ])
  })
})

describe('App editing', () => {
  it("When the sample's first place is deleted, App shall replay without the race.", async () => {
    const w = mount(App)
    const placeRow = w
      .findAll('[data-testid="event"]')
      .find((r) => r.text().includes('t=128') && r.text().includes('玩家放兵'))!
    await placeRow.get('[data-testid="delete"]').trigger('click')
    expect(w.findAll('[data-testid="event"]').some((r) => r.text().includes('玩家抽兵 (B)'))).toBe(
      false,
    )
    const rangeInput = w.get('input[type="range"]')
    await rangeInput.setValue('129')
    expect(w.get('[data-cell="B"] [data-testid="mark"]').text()).toBe('魚')
  })
})
