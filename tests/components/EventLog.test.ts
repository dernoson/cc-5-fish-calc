import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import EventLog from '../../src/components/EventLog.vue'
import { makeFrame } from '../frame-fixture'

const frames = [0, 8, 20].map((tick, i) => ({
  ...makeFrame({ tick }),
  events: [{ actor: `E${i + 1}`, text: `event ${i}` }],
}))

describe('EventLog', () => {
  it('EventLog shall list the events of every frame up to and including the current one.', () => {
    const w = mount(EventLog, { props: { frames, index: 1 } })
    expect(w.findAll('[data-testid="event"]').map((e) => e.text())).toEqual([
      expect.stringContaining('event 0'),
      expect.stringContaining('event 1'),
    ])
  })

  it("EventLog shall mark only the current frame's events as current.", () => {
    const w = mount(EventLog, { props: { frames, index: 1 } })
    const current = w.findAll('[data-testid="event"][data-current="true"]')
    expect(current.map((e) => e.text())).toEqual([expect.stringContaining('event 1')])
  })
})
