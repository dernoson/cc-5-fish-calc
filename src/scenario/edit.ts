/** Adding, changing and deleting the player-controlled actions of a scenario, without mutating it. */
import type { PlayerCell, Scenario } from './scenario'

/** Which action of a scenario: a fish's entry, or a soldier action by its position in its list. */
export type ActionRef =
  { type: 'enter'; fish: string } | { type: 'place' | 'remove'; index: number }

/** A new action to add. */
export type NewAction =
  { type: 'enter'; tick: number } | { type: 'place' | 'remove'; tick: number; cell: PlayerCell }

/** Changes for an existing action; `cell` applies to soldier actions only. */
export interface ActionChange {
  tick: number
  cell?: PlayerCell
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
  const key = listOf(action.type)
  return { ...scenario, [key]: [...scenario[key], { tick: action.tick, cell: action.cell }] }
}
