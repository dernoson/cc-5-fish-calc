import { describe, it, expect, vi, afterEach } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import EventLog from '../../src/components/EventLog.vue'
import type { Frame, TraceEvent } from '../../src/trace/types'
import { makeFrame } from '../frame-fixture'

const frame = (tick: number, events: TraceEvent[]): Frame => ({ ...makeFrame({ tick }), events })

const frames = [
  frame(0, [{ kind: 'enterStart', fish: 'F1', cell: 'C' }]),
  frame(8, [{ kind: 'enterDone', fish: 'F1', cell: 'C' }]),
  frame(20, [{ kind: 'place', cell: 'B', index: 0 }]),
]

const failing = [
  frame(0, [{ kind: 'place', cell: 'B', index: 0 }]),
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

  describe('editing', () => {
    const editable = [
      frame(0, [
        { kind: 'enter', fish: 'F1' },
        { kind: 'enterStart', fish: 'F1', cell: 'C' },
      ]),
      frame(8, [{ kind: 'enterDone', fish: 'F1', cell: 'C' }]),
      frame(20, [
        { kind: 'place', cell: 'B', index: 0 },
        { kind: 'note', text: '看這裡', index: 0 },
      ]),
    ]
    const props = { frames: editable, index: 2, tick: 25 }

    it('EventLog shall offer edit and delete only on rows of player-controlled actions.', () => {
      const w = mount(EventLog, { props })
      const rows = w.findAll('[data-testid="event"]')
      const withDelete = rows.filter((r) => r.find('[data-testid="delete"]').exists())
      expect(withDelete.map((r) => r.text())).toEqual([
        expect.stringContaining('F1 進場'),
        expect.stringContaining('玩家放兵 (B)'),
        expect.stringContaining('註解：看這裡'),
      ])
    })

    it('When delete is clicked on a row, EventLog shall emit delete-action with its action.', async () => {
      const w = mount(EventLog, { props })
      await w.findAll('[data-testid="delete"]')[1]!.trigger('click')
      expect(w.emitted('delete-action')).toEqual([[{ type: 'place', index: 0 }]])
      expect(w.emitted('select')).toBeUndefined()
    })

    it('When an edited row is saved, EventLog shall emit update-action with the new tick and cell.', async () => {
      const w = mount(EventLog, { props })
      await w.findAll('[data-testid="edit"]')[1]!.trigger('click')
      await w.get('[data-testid="edit-tick"]').setValue('33')
      await w.get('[data-testid="edit-cell"]').setValue('C')
      await w.get('[data-testid="edit-save"]').trigger('click')
      expect(w.emitted('update-action')).toEqual([
        [
          { type: 'place', index: 0 },
          { tick: 33, cell: 'C' },
        ],
      ])
    })

    it('EventLog shall show the time of each row as seconds:ticks.', () => {
      const w = mount(EventLog, { props })
      const place = w.findAll('[data-testid="event"]').find((r) => r.text().includes('玩家放兵'))!
      expect(place.text()).toContain('0:20')
    })

    it("When a row is edited, EventLog shall fill the time box with the row's time as seconds:ticks.", async () => {
      const w = mount(EventLog, { props })
      await w.findAll('[data-testid="edit"]')[1]!.trigger('click')
      expect((w.get('[data-testid="edit-tick"]').element as HTMLInputElement).value).toBe('0:20')
    })

    it('When an edited time is given as seconds:ticks, EventLog shall emit it as a tick.', async () => {
      const w = mount(EventLog, { props })
      await w.findAll('[data-testid="edit"]')[1]!.trigger('click')
      await w.get('[data-testid="edit-tick"]').setValue('1:03')
      await w.get('[data-testid="edit-save"]').trigger('click')
      expect(w.emitted('update-action')).toEqual([
        [
          { type: 'place', index: 0 },
          { tick: 33, cell: 'B' },
        ],
      ])
    })

    it('When an entry row is edited, EventLog shall offer the tick only.', async () => {
      const w = mount(EventLog, { props })
      await w.findAll('[data-testid="edit"]')[0]!.trigger('click')
      expect(w.find('[data-testid="edit-cell"]').exists()).toBe(false)
      await w.get('[data-testid="edit-tick"]').setValue('4')
      await w.get('[data-testid="edit-save"]').trigger('click')
      expect(w.emitted('update-action')).toEqual([[{ type: 'enter', fish: 'F1' }, { tick: 4 }]])
    })

    it('When a note row is edited, EventLog shall offer its tick and text and no cell.', async () => {
      const w = mount(EventLog, { props })
      await w.findAll('[data-testid="edit"]')[2]!.trigger('click')
      expect(w.find('[data-testid="edit-cell"]').exists()).toBe(false)
      await w.get('[data-testid="edit-text"]').setValue('改過')
      await w.get('[data-testid="edit-save"]').trigger('click')
      expect(w.emitted('update-action')).toEqual([
        [
          { type: 'note', index: 0 },
          { tick: 20, text: '改過' },
        ],
      ])
    })

    it('When the add bar adds a note, EventLog shall ask for its text instead of a cell.', async () => {
      const w = mount(EventLog, { props })
      await w.get('[data-testid="add-type"]').setValue('note')
      expect(w.find('[data-testid="add-cell"]').exists()).toBe(false)
      await w.get('[data-testid="add-text"]').setValue('新的註解')
      await w.get('[data-testid="add-submit"]').trigger('click')
      expect(w.emitted('add-action')).toEqual([[{ type: 'note', tick: 25, text: '新的註解' }]])
    })

    it('While the note text is blank, EventLog shall disable adding the note.', async () => {
      const w = mount(EventLog, { props })
      await w.get('[data-testid="add-type"]').setValue('note')
      await w.get('[data-testid="add-text"]').setValue('   ')
      expect(w.get('[data-testid="add-submit"]').attributes('disabled')).toBeDefined()
      await w.get('[data-testid="add-submit"]').trigger('click')
      expect(w.emitted('add-action')).toBeUndefined()
    })

    it('While an edited note is blank, EventLog shall disable saving it.', async () => {
      const w = mount(EventLog, { props })
      await w.findAll('[data-testid="edit"]')[2]!.trigger('click')
      await w.get('[data-testid="edit-text"]').setValue('')
      expect(w.get('[data-testid="edit-save"]').attributes('disabled')).toBeDefined()
    })

    it('When a note is added, EventLog shall trim the spaces around its text.', async () => {
      const w = mount(EventLog, { props })
      await w.get('[data-testid="add-type"]').setValue('note')
      await w.get('[data-testid="add-text"]').setValue('  看這裡  ')
      await w.get('[data-testid="add-submit"]').trigger('click')
      expect(w.emitted('add-action')).toEqual([[{ type: 'note', tick: 25, text: '看這裡' }]])
    })

    it('When the add bar is submitted, EventLog shall emit add-action at the current tick by default.', async () => {
      const w = mount(EventLog, { props })
      await w.get('[data-testid="add-type"]').setValue('remove')
      await w.get('[data-testid="add-cell"]').setValue('A')
      await w.get('[data-testid="add-submit"]').trigger('click')
      expect(w.emitted('add-action')).toEqual([[{ type: 'remove', tick: 25, cell: 'A' }]])
    })
  })
})
