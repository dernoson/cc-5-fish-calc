import { describe, it, expect, vi, afterEach } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import EventLog from '../../src/components/EventLog.vue'
import { makeFrame } from '../frame-fixture'

const frames = [0, 8, 20].map((tick, i) => ({
  ...makeFrame({ tick }),
  events: [{ actor: `F${i + 1}`, text: `event ${i}` }],
}))

afterEach(() => {
  vi.restoreAllMocks()
})

describe('EventLog', () => {
  it('EventLog shall list the events of every frame.', () => {
    const w = mount(EventLog, { props: { frames, index: 1 } })
    expect(w.findAll('[data-testid="event"]').map((e) => e.text())).toEqual([
      expect.stringContaining('event 0'),
      expect.stringContaining('event 1'),
      expect.stringContaining('event 2'),
    ])
  })

  it("EventLog shall mark only the current frame's events as current.", () => {
    const w = mount(EventLog, { props: { frames, index: 1 } })
    const current = w.findAll('[data-testid="event"][data-current="true"]')
    expect(current.map((e) => e.text())).toEqual([expect.stringContaining('event 1')])
  })

  it('EventLog shall mark the events of frames after the current one as future.', () => {
    const w = mount(EventLog, { props: { frames, index: 1 } })
    const future = w.findAll('[data-testid="event"][data-future="true"]')
    expect(future.map((e) => e.text())).toEqual([expect.stringContaining('event 2')])
  })

  it('When an event is clicked, EventLog shall emit select with the index of its frame.', async () => {
    const w = mount(EventLog, { props: { frames, index: 0 } })
    await w.findAll('[data-testid="event"]')[2]!.trigger('click')
    expect(w.emitted('select')).toEqual([[2]])
  })

  it('When the current frame changes, EventLog shall scroll its own list to the current events.', async () => {
    const scrollTo = vi.fn()
    Object.defineProperty(HTMLElement.prototype, 'scrollTo', {
      value: scrollTo,
      configurable: true,
    })
    const w = mount(EventLog, { props: { frames, index: 0 } })
    scrollTo.mockClear()
    await w.setProps({ index: 2 })
    await flushPromises()
    expect(scrollTo).toHaveBeenCalledTimes(1)
    expect(scrollTo.mock.contexts[0]).toBe(w.element)
  })
})
