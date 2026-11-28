import { describe, it, expect } from 'vitest'
import { formatEvent, groupRows, type LogRow } from '../../src/trace/events'
import type { TraceEvent } from '../../src/trace/types'

describe('formatEvent', () => {
  it.each([
    [{ kind: 'enterStart', fish: 'F1', cell: 'C' }, 'F1 (C) 入水開始'],
    [{ kind: 'enterDone', fish: 'F1', cell: 'C' }, 'F1 (C) 入水完成'],
    [{ kind: 'swimFail', fish: 'F1', cell: 'C' }, 'F1 (C) 嘗試游動失敗'],
    [{ kind: 'swimOk', fish: 'F1', from: 'C', to: 'B' }, 'F1 (C -> B) 游動成功'],
    [{ kind: 'exit', fish: 'F1', from: 'C', to: 'D' }, 'F1 (C -> D) 出水完成'],
    [{ kind: 'place', cell: 'B', index: 0 }, '玩家放兵 (B)'],
    [{ kind: 'enter', fish: 'F1' }, 'F1 進場'],
    [{ kind: 'note', text: '看這裡', index: 0 }, '註解：看這裡'],
    [{ kind: 'placeInvalid', cell: 'B', index: 0 }, '玩家放兵 (B)（無效）'],
    [{ kind: 'removeInvalid', cell: 'B', index: 0 }, '玩家抽兵 (B)（無效）'],
    [{ kind: 'arrived', fish: 'F4' }, 'F4 (Y) 抵達目的地'],
    [{ kind: 'remove', cell: 'B', index: 0 }, '玩家抽兵 (B)'],
  ] as [TraceEvent, string][])('formatEvent shall write %o as %s.', (event, text) => {
    expect(formatEvent(event)).toBe(text)
  })

  it.each([
    { kind: 'walk', fish: 'F1', cell: 'C' },
    { kind: 'swimArrive', fish: 'F1', cell: 'B', marked: true },
  ] as TraceEvent[])(
    'formatEvent shall return null for %o, which the log does not list.',
    (event) => {
      expect(formatEvent(event)).toBeNull()
    },
  )
})

const row = (key: string, event: TraceEvent): LogRow => ({
  key,
  frame: 0,
  tick: 0,
  event,
  text: formatEvent(event)!,
})
const fail = (key: string) => row(key, { kind: 'swimFail', fish: key, cell: 'B' })
const place = (key: string) => row(key, { kind: 'place', cell: 'B', index: 0 })

describe('groupRows', () => {
  it('groupRows shall fold two or more adjacent swim failures into one group.', () => {
    const items = groupRows([place('p'), fail('a'), fail('b'), fail('c'), place('q')])
    expect(items.map((i) => (i.type === 'group' ? i.rows.map((r) => r.key) : i.row.key))).toEqual([
      'p',
      ['a', 'b', 'c'],
      'q',
    ])
  })

  it('groupRows shall leave a lone swim failure as a row.', () => {
    const items = groupRows([place('p'), fail('a'), place('q'), fail('b')])
    expect(items.every((i) => i.type === 'row')).toBe(true)
  })
})
