import { describe, it, expect } from 'vitest'
import { History } from '../../src/scenario/history'

describe('History', () => {
  it('When a step is undone, History shall go back to the value before it.', () => {
    const h = new History(1)
    h.commit(2)
    h.commit(3)
    h.undo()
    expect(h.present).toBe(2)
  })

  it('When an undone step is redone, History shall return to it.', () => {
    const h = new History(1)
    h.commit(2)
    h.undo()
    h.redo()
    expect(h.present).toBe(2)
  })

  it('When a new step is committed after an undo, History shall drop the steps that could be redone.', () => {
    const h = new History(1)
    h.commit(2)
    h.undo()
    h.commit(5)
    expect(h.canRedo).toBe(false)
    h.undo()
    expect(h.present).toBe(1)
  })

  it('When reset, History shall hold the new value with nothing to undo or redo.', () => {
    const h = new History(1)
    h.commit(2)
    h.reset(9)
    expect([h.present, h.canUndo, h.canRedo]).toEqual([9, false, false])
  })

  it('With nothing to undo or redo, undo and redo shall leave History as it is.', () => {
    const h = new History(1)
    h.undo()
    h.redo()
    expect(h.present).toBe(1)
  })
})
