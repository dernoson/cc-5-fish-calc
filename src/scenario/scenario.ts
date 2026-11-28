/** The inputs of one simulation, and reading and writing them as a JSON file. */

/** A cell the player can put a 兵 on. */
export type PlayerCell = 'A' | 'B' | 'C'

/** One player action on a cell at a tick. */
export interface SoldierAction {
  tick: number
  cell: PlayerCell
  /** Set on actions the planner added; planning again replaces them. */
  planned?: true
}

/** A note shown in the event log at a tick; it does not affect the simulation. */
export interface Note {
  tick: number
  text: string
}

/** A span of ticks, both ends included. */
export interface Interval {
  from: number
  to: number
}

/** Everything a simulation needs: when each fish arrives and what the player does. */
export interface Scenario {
  version: 1
  /** In processing order; `enterTick` is the tick the fish steps onto the edge of C. */
  fish: { id: string; enterTick: number }[]
  placeSoldier: SoldierAction[]
  removeSoldier: SoldierAction[]
  notes: Note[]
  /** Ticks at which the planner may not place a 兵, on any cell. */
  forbidPlace: Interval[]
  /** Ticks at which the planner may not remove a 兵, on any cell. */
  forbidRemove: Interval[]
}

/** The outcome of reading a scenario file; `error` names the offending field. */
export type ParseResult = { ok: true; scenario: Scenario } | { ok: false; error: string }

const PLAYER_CELLS: readonly string[] = ['A', 'B', 'C']

class FieldError extends Error {}

const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v)

function tickAt(v: unknown, path: string): number {
  if (typeof v !== 'number' || !Number.isInteger(v) || v < 0)
    throw new FieldError(`${path} 必須是非負整數`)
  return v
}

function listAt(root: Record<string, unknown>, key: string): unknown[] {
  const v = root[key]
  if (!Array.isArray(v)) throw new FieldError(`${key} 必須是陣列`)
  return v
}

function actionsAt(root: Record<string, unknown>, key: string): SoldierAction[] {
  return listAt(root, key).map((a, i) => {
    const path = `${key}[${i}]`
    if (!isRecord(a)) throw new FieldError(`${path} 必須是物件`)
    if (typeof a.cell !== 'string' || !PLAYER_CELLS.includes(a.cell))
      throw new FieldError(`${path}.cell 必須是 A、B 或 C`)
    if (a.planned !== undefined && typeof a.planned !== 'boolean')
      throw new FieldError(`${path}.planned 必須是 true 或 false`)
    const action: SoldierAction = {
      tick: tickAt(a.tick, `${path}.tick`),
      cell: a.cell as PlayerCell,
    }
    if (a.planned) action.planned = true
    return action
  })
}

function notesAt(root: Record<string, unknown>): Note[] {
  if (root.notes === undefined) return []
  return listAt(root, 'notes').map((n, i) => {
    const path = `notes[${i}]`
    if (!isRecord(n)) throw new FieldError(`${path} 必須是物件`)
    if (typeof n.text !== 'string') throw new FieldError(`${path}.text 必須是字串`)
    return { tick: tickAt(n.tick, `${path}.tick`), text: n.text }
  })
}

function intervalsAt(root: Record<string, unknown>, key: string): Interval[] {
  if (root[key] === undefined) return []
  return listAt(root, key).map((v, i) => {
    const path = `${key}[${i}]`
    if (!isRecord(v)) throw new FieldError(`${path} 必須是物件`)
    const from = tickAt(v.from, `${path}.from`)
    const to = tickAt(v.to, `${path}.to`)
    if (to < from) throw new FieldError(`${path} 的 to 不可小於 from`)
    return { from, to }
  })
}

/** Reads a scenario file's text, checking every field; `notes` and the intervals may be left out. */
export function parseScenario(text: string): ParseResult {
  let root: unknown
  try {
    root = JSON.parse(text)
  } catch {
    return { ok: false, error: '不是有效的 JSON' }
  }
  try {
    if (!isRecord(root)) throw new FieldError('最外層必須是物件')
    if (root.version !== 1) throw new FieldError('version 必須是 1')
    const seen = new Set<string>()
    const fish = listAt(root, 'fish').map((f, i) => {
      const path = `fish[${i}]`
      if (!isRecord(f)) throw new FieldError(`${path} 必須是物件`)
      if (typeof f.id !== 'string' || f.id === '') throw new FieldError(`${path}.id 必須是非空字串`)
      if (seen.has(f.id)) throw new FieldError(`${path}.id 與前面的魚重複：${f.id}`)
      seen.add(f.id)
      return { id: f.id, enterTick: tickAt(f.enterTick, `${path}.enterTick`) }
    })
    return {
      ok: true,
      scenario: {
        version: 1,
        fish,
        placeSoldier: actionsAt(root, 'placeSoldier'),
        removeSoldier: actionsAt(root, 'removeSoldier'),
        notes: notesAt(root),
        forbidPlace: intervalsAt(root, 'forbidPlace'),
        forbidRemove: intervalsAt(root, 'forbidRemove'),
      },
    }
  } catch (e) {
    if (e instanceof FieldError) return { ok: false, error: e.message }
    throw e
  }
}

/** Writes a scenario as indented JSON text. */
export function serializeScenario(scenario: Scenario): string {
  return JSON.stringify(scenario, null, 2) + '\n'
}
