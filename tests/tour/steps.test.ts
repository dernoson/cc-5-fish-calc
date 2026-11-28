import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import App from '../../src/App.vue'
import { TOUR_STEPS } from '../../src/tour/steps'

describe('TOUR_STEPS', () => {
  it('Every tour step shall point at a different part of the page.', () => {
    const targets = TOUR_STEPS.map((s) => s.target)
    expect(new Set(targets).size).toBe(targets.length)
  })

  it('Every tour step shall point at a part that the page shows.', () => {
    const w = mount(App, { attachTo: document.body })
    for (const s of TOUR_STEPS) expect(w.find(`[data-tour="${s.target}"]`).exists()).toBe(true)
    w.unmount()
  })

  it('The tour shall start with the playback bar and the map before the editing parts.', () => {
    const targets = TOUR_STEPS.map((s) => s.target)
    expect(targets.indexOf('playback')).toBeLessThan(targets.indexOf('events'))
    expect(targets.indexOf('map')).toBeLessThan(targets.indexOf('plan'))
  })
})
