import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import TraceViewer from '../../src/components/TraceViewer.vue'
import type { Trace } from '../../src/trace/types'
import { makeFrame } from '../frame-fixture'

const trace: Trace = {
  title: 't',
  description: 'd',
  assumptions: [],
  frames: [makeFrame({ tick: 0 }), makeFrame({ tick: 8 })],
}

describe('TraceViewer', () => {
  it("TraceViewer shall start at the first frame's tick.", () => {
    const w = mount(TraceViewer, { props: { trace } })
    expect(w.get('[data-testid="tick"]').text()).toContain('0')
  })

  it("When next is clicked, TraceViewer shall show the following frame's tick.", async () => {
    const w = mount(TraceViewer, { props: { trace } })
    await w.get('[data-testid="next"]').trigger('click')
    expect(w.get('[data-testid="tick"]').text()).toContain('8')
  })
})
