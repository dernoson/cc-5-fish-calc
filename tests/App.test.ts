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
