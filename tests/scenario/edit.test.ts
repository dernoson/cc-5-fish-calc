import { describe, it, expect } from 'vitest'
import {
  addAction,
  addForbid,
  deleteAction,
  deleteForbid,
  updateAction,
} from '../../src/scenario/edit'
import { handScenario } from '../fixtures/hand-scenario'
import type { Scenario } from '../../src/scenario/scenario'

const base: Scenario = {
  version: 1,
  fish: [
    { id: 'F1', enterTick: 0 },
    { id: 'F2', enterTick: 50 },
  ],
  placeSoldier: [
    { tick: 10, cell: 'B' },
    { tick: 30, cell: 'B' },
    { tick: 12, cell: 'A' },
  ],
  removeSoldier: [
    { tick: 20, cell: 'B' },
    { tick: 40, cell: 'B' },
    { tick: 15, cell: 'C' },
  ],
  notes: [{ tick: 5, text: 'start' }],
  forbidPlace: [],
  forbidRemove: [],
}

describe('updateAction', () => {
  it("updateAction shall change a fish's enter tick.", () => {
    const s = updateAction(base, { type: 'enter', fish: 'F2' }, { tick: 70 })
    expect(s.fish[1]).toEqual({ id: 'F2', enterTick: 70 })
  })

  it("updateAction shall change a soldier action's tick and cell.", () => {
    const s = updateAction(base, { type: 'remove', index: 2 }, { tick: 16, cell: 'A' })
    expect(s.removeSoldier[2]).toEqual({ tick: 16, cell: 'A' })
  })

  it("updateAction shall change a note's tick and text.", () => {
    const s = updateAction(base, { type: 'note', index: 0 }, { tick: 6, text: 'later' })
    expect(s.notes).toEqual([{ tick: 6, text: 'later' }])
  })

  it('updateAction shall leave the given scenario unchanged.', () => {
    updateAction(base, { type: 'place', index: 0 }, { tick: 99, cell: 'C' })
    expect(base.placeSoldier[0]).toEqual({ tick: 10, cell: 'B' })
  })
})

describe('deleteAction', () => {
  it('When a place is deleted, deleteAction shall also delete the removal that picks up its 兵.', () => {
    const s = deleteAction(base, { type: 'place', index: 0 })
    expect(s.placeSoldier).toEqual([
      { tick: 30, cell: 'B' },
      { tick: 12, cell: 'A' },
    ])
    expect(s.removeSoldier).toEqual([
      { tick: 40, cell: 'B' },
      { tick: 15, cell: 'C' },
    ])
  })

  it('When a place is deleted, deleteAction shall count a removal in the same tick as picking up its 兵.', () => {
    const s = deleteAction(
      {
        ...base,
        placeSoldier: [{ tick: 20, cell: 'B' }],
        removeSoldier: [{ tick: 20, cell: 'B' }],
      },
      { type: 'place', index: 0 },
    )
    expect(s.removeSoldier).toEqual([])
  })

  it('If no removal on the cell comes before the next place there, then deleteAction shall delete the place alone.', () => {
    const s = deleteAction(
      {
        ...base,
        placeSoldier: [
          { tick: 10, cell: 'B' },
          { tick: 30, cell: 'B' },
        ],
        removeSoldier: [{ tick: 40, cell: 'B' }],
      },
      { type: 'place', index: 0 },
    )
    expect(s.removeSoldier).toEqual([{ tick: 40, cell: 'B' }])
  })

  it('When a removal is deleted, deleteAction shall delete it alone.', () => {
    const s = deleteAction(base, { type: 'remove', index: 0 })
    expect(s.placeSoldier).toEqual(base.placeSoldier)
    expect(s.removeSoldier).toEqual([
      { tick: 40, cell: 'B' },
      { tick: 15, cell: 'C' },
    ])
  })

  it('When a note is deleted, deleteAction shall delete it alone.', () => {
    const s = deleteAction(base, { type: 'note', index: 0 })
    expect(s.notes).toEqual([])
    expect(s.placeSoldier).toEqual(base.placeSoldier)
  })

  it('When a fish is deleted, deleteAction shall remove that fish only.', () => {
    const s = deleteAction(base, { type: 'enter', fish: 'F1' })
    expect(s.fish).toEqual([{ id: 'F2', enterTick: 50 }])
    expect(s.placeSoldier).toEqual(base.placeSoldier)
  })

  it("When the hand example's first place is deleted, deleteAction shall also delete the removal at t=135.", () => {
    const s = deleteAction(handScenario, { type: 'place', index: 0 })
    expect(s.removeSoldier).toEqual([])
    expect(s.placeSoldier).toEqual([{ tick: 480, cell: 'B' }])
  })
})

describe('addAction', () => {
  it('When a fish is added, addAction shall number it one past the highest existing number.', () => {
    const s = addAction(base, { type: 'enter', tick: 90 })
    expect(s.fish[s.fish.length - 1]).toEqual({ id: 'F3', enterTick: 90 })
  })

  it('addAction shall append a note with its tick and text.', () => {
    const s = addAction(base, { type: 'note', tick: 9, text: 'look' })
    expect(s.notes[s.notes.length - 1]).toEqual({ tick: 9, text: 'look' })
  })

  it('addAction shall append a soldier action to its list.', () => {
    const s = addAction(base, { type: 'place', tick: 5, cell: 'C' })
    expect(s.placeSoldier[s.placeSoldier.length - 1]).toEqual({ tick: 5, cell: 'C' })
  })
})

describe('forbidden intervals', () => {
  it('addForbid shall append an interval to the list of its kind.', () => {
    const s = addForbid(base, 'remove', { from: 7, to: 9 })
    expect(s.forbidRemove).toEqual([{ from: 7, to: 9 }])
    expect(s.forbidPlace).toEqual([])
  })

  it('deleteForbid shall remove the interval at the given position of its kind.', () => {
    const s = deleteForbid(
      addForbid(addForbid(base, 'place', { from: 1, to: 2 }), 'place', { from: 5, to: 6 }),
      'place',
      0,
    )
    expect(s.forbidPlace).toEqual([{ from: 5, to: 6 }])
  })
})
