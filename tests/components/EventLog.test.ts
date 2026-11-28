import { describe, it, expect, vi, afterEach } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import EventLog from '../../src/components/EventLog.vue'
import type { Frame, TraceEvent } from '../../src/trace/types'
import { makeFrame } from '../frame-fixture'

const frame = (tick: number, events: TraceEvent[]): Frame => ({ ...makeFrame({ tick }), events })

const frames = [
  frame(0, [{ kind: 'enterStart', fish: 'F1', cell: 'C' }]),
  frame(8, [{ kind: 'enterDone', fish: 'F1', cell: 'C' }]),
  frame(20, [{ kind: 'place', cell: 'B' }]),
]

const failing = [
  frame(0, [{ kind: 'place', cell: 'B' }]),
  frame(120, [{ kind: 'swimFail', fish: 'F1', cell: 'B' }]),
  frame(130, [{ kind: 'walk', fish: 'F3', cell: 'C' }]),
  frame(240, [{ kind: 'swimFail', fish: 'F1', cell: 'B' }]),
  frame(250, [{ kind: 'swimFail', fish: 'F2', cell: 'A' }]),
]

const texts = (w: ReturnType<typeof mount>) =>
  w.findAll('[data-testid="event"]').map((e) => e.text())

afterEach(() => {
  vi.restoreAllMocks()
})

describe('EventLog', () => {
  it('EventLog shall list the events of every frame in their display format.', () => {
    const w = mount(EventLog, { props: { frames, index: 1 } })
    expect(texts(w)).toEqual([
      expect.stringContaining('F1 (C) 入水開始'),
      expect.stringContaining('F1 (C) 入水完成'),
      expect.stringContaining('玩家放兵 (B)'),
    ])
  })

  it('EventLog shall leave out the events that have no display format.', () => {
    const w = mount(EventLog, { props: { frames: failing, index: 0 } })
    expect(w.text()).not.toContain('F3')
  })

  it("EventLog shall mark only the current frame's events as current.", () => {
    const w = mount(EventLog, { props: { frames, index: 1 } })
    const current = w.findAll('[data-testid="event"][data-current="true"]')
    expect(current.map((e) => e.text())).toEqual([expect.stringContaining('入水完成')])
  })

  it('EventLog shall mark the events of frames after the current one as future.', () => {
    const w = mount(EventLog, { props: { frames, index: 1 } })
    const future = w.findAll('[data-testid="event"][data-future="true"]')
    expect(future.map((e) => e.text())).toEqual([expect.stringContaining('玩家放兵')])
  })

  it('When an event is clicked, EventLog shall emit select with the index of its frame.', async () => {
    const w = mount(EventLog, { props: { frames, index: 0 } })
    await w.findAll('[data-testid="event"]')[2]!.trigger('click')
    expect(w.emitted('select')).toEqual([[2]])
  })

  it('When adjacent listed events are swim failures, EventLog shall fold them into one row with their count.', () => {
    const w = mount(EventLog, { props: { frames: failing, index: 4 } })
    expect(w.get('[data-testid="group"]').text()).toContain('3 次嘗試游動失敗')
    expect(texts(w)).toEqual([expect.stringContaining('玩家放兵 (B)')])
  })

  it('When a folded row is clicked, EventLog shall show each swim failure inside it.', async () => {
    const w = mount(EventLog, { props: { frames: failing, index: 4 } })
    await w.get('[data-testid="group"]').trigger('click')
    expect(texts(w)).toEqual([
      expect.stringContaining('玩家放兵 (B)'),
      expect.stringContaining('F1 (B) 嘗試游動失敗'),
      expect.stringContaining('F1 (B) 嘗試游動失敗'),
      expect.stringContaining('F2 (A) 嘗試游動失敗'),
    ])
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
