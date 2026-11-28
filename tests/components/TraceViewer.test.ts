import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import TraceViewer from '../../src/components/TraceViewer.vue'
import type { Trace } from '../../src/trace/types'
import { makeFrame } from '../frame-fixture'

const trace: Trace = {
  title: 't',
  description: 'd',
  assumptions: [],
  frames: [
    {
      ...makeFrame({
        tick: 0,
        cells: { C: { mark: 'occupy' } },
        enemies: [{ id: 'F1', phase: 'entering', cell: 'C', progress: { done: 0, total: 8 } }],
      }),
      events: [{ kind: 'enterStart', fish: 'F1', cell: 'C' }],
    },
    {
      ...makeFrame({
        tick: 8,
        cells: { C: { mark: 'fish' } },
        enemies: [{ id: 'F1', phase: 'inWater', cell: 'C', progress: { done: 0, total: 120 } }],
      }),
      events: [{ kind: 'enterDone', fish: 'F1', cell: 'C' }],
    },
    {
      ...makeFrame({
        tick: 20,
        cells: { B: { mark: 'soldier' }, C: { mark: 'fish' } },
        enemies: [{ id: 'F1', phase: 'inWater', cell: 'C', progress: { done: 12, total: 120 } }],
      }),
      events: [{ kind: 'place', cell: 'B', index: 0 }],
    },
  ],
}

const tickText = (w: ReturnType<typeof mount>) => w.get('[data-testid="tick"]').text()

describe('TraceViewer', () => {
  it("TraceViewer shall start at the first frame's tick.", () => {
    const w = mount(TraceViewer, { props: { trace } })
    expect(tickText(w)).toContain('0')
  })

  it('TraceViewer shall show the current time over the last time as seconds:ticks.', async () => {
    const w = mount(TraceViewer, { props: { trace } })
    await w.get('input[type="range"]').setValue('5')
    expect(w.get('[data-testid="tick-line"]').text()).toBe('時間 0:05 / 0:20')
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

  it("When an event is clicked, TraceViewer shall move to that event's tick.", async () => {
    const w = mount(TraceViewer, { props: { trace } })
    await w.findAll('[data-testid="event"]')[1]!.trigger('click')
    expect(tickText(w)).toContain('8')
  })

  it('When next is clicked, TraceViewer shall move forward by one tick.', async () => {
    const w = mount(TraceViewer, { props: { trace } })
    await w.get('[data-testid="next"]').trigger('click')
    expect(tickText(w)).toContain('1')
  })

  it('While between two frames, TraceViewer shall show the state of the earlier frame.', async () => {
    const w = mount(TraceViewer, { props: { trace } })
    await w.get('input[type="range"]').setValue('5')
    expect(w.get('[data-cell="C"] [data-testid="mark"]').text()).toBe('占')
    expect(w.findAll('[data-testid="event"][data-current="true"]').map((e) => e.text())).toEqual([
      expect.stringContaining('入水開始'),
    ])
  })

  it('While a fish is in the water, TraceViewer shall count its ticks since the last attempt up with the tick.', async () => {
    const w = mount(TraceViewer, { props: { trace } })
    await w.get('input[type="range"]').setValue('8')
    await w.get('[data-testid="next"]').trigger('click')
    await w.get('[data-testid="next"]').trigger('click')
    expect(w.get('[data-enemy="F1"] [data-testid="phase"]').text()).toBe('水中（2/120）')
  })

  it('While a fish is entering the water, TraceViewer shall count its progress up with the tick.', async () => {
    const w = mount(TraceViewer, { props: { trace } })
    await w.get('input[type="range"]').setValue('3')
    expect(w.get('[data-cell="C"] [data-testid="enemy"]').text()).toContain('3/8')
  })
})
