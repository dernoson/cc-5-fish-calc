/** How trace events read in the event log, and how runs of swim failures fold together. */
import type { Frame, TraceEvent } from './types'

/** The log's text for `event`, or `null` for the kinds the log leaves out. */
export function formatEvent(event: TraceEvent): string | null {
  switch (event.kind) {
    case 'enterStart':
      return `${event.fish} (${event.cell}) 入水開始`
    case 'enterDone':
      return `${event.fish} (${event.cell}) 入水完成`
    case 'swimFail':
      return `${event.fish} (${event.cell}) 嘗試游動失敗`
    case 'swimOk':
      return `${event.fish} (${event.from} -> ${event.to}) 游動成功`
    case 'exitStart':
      return `${event.fish} (${event.from} -> ${event.to}) 出水開始`
    case 'exit':
      return `${event.fish} (${event.from} -> ${event.to}) 出水完成`
    case 'place':
      return `玩家放兵 (${event.cell})`
    case 'remove':
      return `玩家抽兵 (${event.cell})`
    case 'placeInvalid':
      return `玩家放兵 (${event.cell})（無效）`
    case 'removeInvalid':
      return `玩家抽兵 (${event.cell})（無效）`
    case 'enter':
      return `${event.fish} 進場`
    case 'note':
      return `註解：${event.text}`
    case 'arrived':
      return `${event.fish} (Y) 抵達目的地`
    default:
      return null
  }
}

/** One listed event: where it came from and how it reads. */
export interface LogRow {
  key: string
  /** Index of the frame the event belongs to. */
  frame: number
  tick: number
  event: TraceEvent
  text: string
}

/** A row on its own, or a run of adjacent swim failures shown as one foldable row. */
export type LogItem = { type: 'row'; row: LogRow } | { type: 'group'; key: string; rows: LogRow[] }

/** Folds every run of two or more adjacent swim failures into a group. */
export function groupRows(rows: LogRow[]): LogItem[] {
  const items: LogItem[] = []
  let run: LogRow[] = []
  const flush = () => {
    if (run.length > 1) items.push({ type: 'group', key: `g-${run[0]!.key}`, rows: run })
    else if (run.length === 1) items.push({ type: 'row', row: run[0]! })
    run = []
  }
  for (const row of rows) {
    if (row.event.kind === 'swimFail') {
      run.push(row)
      continue
    }
    flush()
    items.push({ type: 'row', row })
  }
  flush()
  return items
}

/** How an important event is coloured in the log; `null` for the rest. */
export type EventTone = 'enter' | 'place' | 'remove' | 'arrived'

/** The tone of `event`: entries, places, removals (valid or not) and arrivals at Y. */
export function eventTone(event: TraceEvent): EventTone | null {
  switch (event.kind) {
    case 'enter':
      return 'enter'
    case 'place':
    case 'placeInvalid':
      return 'place'
    case 'remove':
    case 'removeInvalid':
      return 'remove'
    case 'arrived':
      return 'arrived'
    default:
      return null
  }
}

/**
 * True when `event`, a passed swim check in frame `index`, ends with the fish arriving the next tick
 * on a cell that holds a 兵, so no 魚 is placed and the fish is trapped.
 */
export function isTrap(frames: Frame[], index: number, event: TraceEvent): boolean {
  if (event.kind !== 'swimOk') return false
  const next = frames[index + 1]
  if (!next || next.tick !== frames[index]!.tick + 1) return false
  const arrived = next.events.some(
    (e) => e.kind === 'swimArrive' && e.fish === event.fish && !e.marked,
  )
  const to = event.to as keyof Frame['cells']
  return arrived && next.cells[to]?.mark === 'soldier'
}
