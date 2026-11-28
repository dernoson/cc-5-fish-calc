import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import App from '../src/App.vue'

describe('App', () => {
  it('App shall title the page 魚行 race condition 模擬.', () => {
    const w = mount(App)
    expect(w.get('h1').text()).toBe('魚行 race condition 模擬')
  })
})
