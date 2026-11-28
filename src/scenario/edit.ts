/** Adding, changing and deleting a scenario's player actions and forbidden intervals, without mutating it. */
import type { Interval, PlayerCell, Scenario } from './scenario'

/** Which action of a scenario: a fish's entry, or a soldier action by its position in its list. */
export type ActionRef =
  { type: 'enter'; fish: string } | { type: 'place' | 'remove' | 'note'; index: number }

/** A new action to add. */
export type NewAction =
  | { type: 'enter'; tick: number }
  | { type: 'place' | 'remove'; tick: number; cell: PlayerCell }
  | { type: 'note'; tick: number; text: string }

/** Changes for an existing action; `cell` applies to soldier actions, `text` to notes. */
export interface ActionChange {
  tick: number
  cell?: PlayerCell
  text?: string
}

const listOf = (type: 'place' | 'remove') => (type === 'place' ? 'placeSoldier' : 'removeSoldier')

/** `scenario` with the action at `ref` given a new tick (and cell). */
export function updateAction(scenario: Scenario, ref: ActionRef, change: ActionChange): Scenario {
  if (ref.type === 'enter') {
    return {
      ...scenario,
      fish: scenario.fish.map((f) => (f.id === ref.fish ? { ...f, enterTick: change.tick } : f)),
    }
  }
  if (ref.type === 'note') {
    return {
      ...scenario,
      notes: scenario.notes.map((n, i) =>
        i === ref.index ? { tick: change.tick, text: change.text ?? n.text } : n,
      ),
    }
  }
  const key = listOf(ref.type)
  return {
    ...scenario,
    [key]: scenario[key].map((a, i) =>
      i === ref.index ? { tick: change.tick, cell: change.cell ?? a.cell } : a,
    ),
  }
}

/**
 * The removal that picks up the 兵 of place `index`: on the same cell, no earlier than the place,
 * and before the next place on that cell. `-1` when there is none.
 */
function pickupOf(scenario: Scenario, index: number): number {
  const place = scenario.placeSoldier[index]!
  const nextPlace = Math.min(
    ...scenario.placeSoldier
      .filter((p, i) => i !== index && p.cell === place.cell && p.tick > place.tick)
      .map((p) => p.tick),
  )
  let found = -1
  scenario.removeSoldier.forEach((r, i) => {
    if (r.cell !== place.cell || r.tick < place.tick || r.tick >= nextPlace) return
    if (found === -1 || r.tick < scenario.removeSoldier[found]!.tick) found = i
  })
  return found
}

/** `scenario` without the action at `ref`; deleting a place also deletes the removal of its 兵. */
export function deleteAction(scenario: Scenario, ref: ActionRef): Scenario {
  if (ref.type === 'enter') {
    return { ...scenario, fish: scenario.fish.filter((f) => f.id !== ref.fish) }
  }
  if (ref.type === 'note') {
    return { ...scenario, notes: scenario.notes.filter((_, i) => i !== ref.index) }
  }
  if (ref.type === 'remove') {
    return { ...scenario, removeSoldier: scenario.removeSoldier.filter((_, i) => i !== ref.index) }
  }
  const pickup = pickupOf(scenario, ref.index)
  return {
    ...scenario,
    placeSoldier: scenario.placeSoldier.filter((_, i) => i !== ref.index),
    removeSoldier: scenario.removeSoldier.filter((_, i) => i !== pickup),
  }
}

/** `scenario` with `action` appended; a new fish is numbered one past the highest `F<n>`. */
export function addAction(scenario: Scenario, action: NewAction): Scenario {
  if (action.type === 'enter') {
    const numbers = scenario.fish.map((f) => Number(/^F(\d+)$/.exec(f.id)?.[1] ?? 0))
    const id = `F${Math.max(0, ...numbers) + 1}`
    return { ...scenario, fish: [...scenario.fish, { id, enterTick: action.tick }] }
  }
  if (action.type === 'note') {
    return { ...scenario, notes: [...scenario.notes, { tick: action.tick, text: action.text }] }
  }
  const key = listOf(action.type)
  return { ...scenario, [key]: [...scenario[key], { tick: action.tick, cell: action.cell }] }
}

/** `scenario` without the actions the planner added. */
export function clearPlanned(scenario: Scenario): Scenario {
  return {
    ...scenario,
    placeSoldier: scenario.placeSoldier.filter((a) => !a.planned),
    removeSoldier: scenario.removeSoldier.filter((a) => !a.planned),
  }
}

/** Which list of forbidden intervals: where the planner may not place, or may not remove. */
export type ForbidKind = 'place' | 'remove'

const forbidList = (kind: ForbidKind) => (kind === 'place' ? 'forbidPlace' : 'forbidRemove')

/** `scenario` with `interval` appended to the forbidden intervals of `kind`. */
export function addForbid(scenario: Scenario, kind: ForbidKind, interval: Interval): Scenario {
  const key = forbidList(kind)
  return { ...scenario, [key]: [...scenario[key], interval] }
}

/** `scenario` without the forbidden interval of `kind` at `index`. */
export function deleteForbid(scenario: Scenario, kind: ForbidKind, index: number): Scenario {
  const key = forbidList(kind)
  return { ...scenario, [key]: scenario[key].filter((_, i) => i !== index) }
}
