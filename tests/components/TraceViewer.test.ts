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

  it('TraceViewer shall place the event log in its own column beside the map and the fish list.', () => {
    const w = mount(TraceViewer, { props: { trace } })
    const left = w.get('[data-testid="left-column"]')
    const right = w.get('[data-testid="right-column"]')
    expect(left.find('[data-cell="A"]').exists()).toBe(true)
    expect(left.find('table').exists()).toBe(true)
    expect(right.find('ol').exists()).toBe(true)
    expect(left.find('ol').exists()).toBe(false)
  })

  it("When an event is clicked, TraceViewer shall show that event's frame.", async () => {
    const withEvents: Trace = {
      ...trace,
      frames: trace.frames.map((f, i) => ({ ...f, events: [{ actor: 'note', text: `e${i}` }] })),
    }
    const w = mount(TraceViewer, { props: { trace: withEvents } })
    await w.findAll('[data-testid="event"]')[1]!.trigger('click')
    expect(w.get('[data-testid="tick"]').text()).toContain('8')
  })

  it("When next is clicked, TraceViewer shall show the following frame's tick.", async () => {
    const w = mount(TraceViewer, { props: { trace } })
    await w.get('[data-testid="next"]').trigger('click')
    expect(w.get('[data-testid="tick"]').text()).toContain('8')
  })
})
