import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import { eventTone, formatEvent, isTrap } from '../../src/trace/events'
import { simulate } from '../../src/sim/simulate'
import EventLog from '../../src/components/EventLog.vue'
import EnemyTable from '../../src/components/EnemyTable.vue'
import { handScenario } from '../fixtures/hand-scenario'
import type { TraceEvent } from '../../src/trace/types'

const frames = simulate(handScenario).frames
const at = (tick: number) => frames.findIndex((f) => f.tick === tick)

describe('eventTone', () => {
  it.each([
    [{ kind: 'enter', fish: 'F1' }, 'enter'],
    [{ kind: 'place', cell: 'B', index: 0 }, 'place'],
    [{ kind: 'placeInvalid', cell: 'B', index: 0 }, 'place'],
    [{ kind: 'remove', cell: 'B', index: 0 }, 'remove'],
    [{ kind: 'removeInvalid', cell: 'B', index: 0 }, 'remove'],
    [{ kind: 'arrived', fish: 'F1' }, 'arrived'],
    [{ kind: 'swimOk', fish: 'F1', from: 'C', to: 'B' }, null],
  ] as [TraceEvent, string | null][])('eventTone shall give %o the tone %s.', (event, tone) => {
    expect(eventTone(event)).toBe(tone)
  })
})

describe('isTrap', () => {
  it('When a fish swims into a cell that holds a 兵 on arrival, isTrap shall be true for its swim.', () => {
    const i = at(128)
    const swim = frames[i]!.events.find((e) => e.kind === 'swimOk')!
    expect(isTrap(frames, i, swim)).toBe(true)
  })

  it('When a fish swims into a cell and places its 魚, isTrap shall be false for its swim.', () => {
    const i = at(278)
    const swim = frames[i]!.events.find((e) => e.kind === 'swimOk')!
    expect(isTrap(frames, i, swim)).toBe(false)
  })
})

describe('event list highlights', () => {
  const w = mount(EventLog, { props: { frames, index: 0 } })
  const row = (text: string) =>
    w.findAll('[data-testid="event"]').find((r) => r.text().includes(text))!

  it('EventLog shall colour entries, places, removals and arrivals each in their own tone.', () => {
    expect(row('F1 進場').attributes('data-tone')).toBe('enter')
    expect(row('玩家放兵').attributes('data-tone')).toBe('place')
    expect(row('玩家抽兵').attributes('data-tone')).toBe('remove')
    expect(row('抵達目的地').attributes('data-tone')).toBe('arrived')
    expect(row('抵達目的地').classes()).toContain('text-red-600')
  })

  it('EventLog shall tag a swim that ends on a 兵 as 卡魚, and no other swim.', () => {
    const tagged = w
      .findAll('[data-testid="trap-tag"]')
      .map((t) => t.element.closest('li')!.textContent)
    expect(tagged).toEqual([expect.stringContaining('F1 (C -> B) 游動成功')])
  })
})

describe('fish list highlight', () => {
  it('EnemyTable shall show the 抵達目的地 phase in red.', () => {
    const w = mount(EnemyTable, { props: { enemies: [{ id: 'F1', phase: 'arrived', cell: 'Y' }] } })
    expect(w.get('[data-testid="phase"]').classes()).toContain('text-red-600')
  })
})

describe('exit events', () => {
  it('formatEvent shall write the start and the end of leaving the water.', () => {
    expect(formatEvent({ kind: 'exitStart', fish: 'F1', from: 'A', to: 'D' })).toBe(
      'F1 (A -> D) 出水開始',
    )
    expect(formatEvent({ kind: 'exit', fish: 'F1', from: 'A', to: 'D' })).toBe(
      'F1 (A -> D) 出水完成',
    )
  })

  it('EnemyTable shall show a fish leaving the water as 出水中 with its count.', () => {
    const w = mount(EnemyTable, {
      props: {
        enemies: [{ id: 'F1', phase: 'exiting', cell: 'D', progress: { done: 5, total: 20 } }],
      },
    })
    expect(w.text()).toContain('出水中')
    expect(w.text()).toContain('5/20')
  })
})
