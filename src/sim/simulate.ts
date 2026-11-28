/** Runs a scenario through the fish rules and records a frame at every tick where something happens. */
import { MARK_LABEL } from '../trace/labels'
import { isWater, moveOrder } from '../trace/map'
import type {
  CellId,
  EnemyPhase,
  EnemyState,
  Frame,
  MarkKind,
  Trace,
  TraceEvent,
  WaterCellId,
} from '../trace/types'
import type { Scenario } from '../scenario/scenario'

/** Ticks simulated past the last input, since stuck fish retry forever. */
export const DEFAULT_HORIZON = 600

const ENTER_TICKS = 8
const ATTEMPT_TICKS = 120
const WALK_TICKS = 18
/** From the centre of a land cell to the edge of the next: half a cell. */
const HALF_WALK_TICKS = WALK_TICKS / 2

type Action =
  | { kind: 'edge'; cell: CellId; from: 'entry' | 'walk' | 'centre' }
  | { kind: 'entered' }
  | { kind: 'arrive' }
  | { kind: 'attempt' }

interface Fish {
  id: string
  phase: EnemyPhase
  cell: CellId | null
  target?: WaterCellId
  retryAt?: number
  /** Tick of the next swim attempt while in the water; kept through a swim. */
  nextAttempt: number
  /** Tick the fish started entering the water, while `entering`. */
  enteringSince: number
  due: number | null
  action: Action | null
}

/** Simulates `scenario` until `horizon` ticks after its last input. */
export function simulate(scenario: Scenario, horizon = DEFAULT_HORIZON): Trace {
  const marks: Record<WaterCellId, MarkKind | null> = {
    A: null,
    B: null,
    C: null,
    X: 'soldier',
    Y: 'soldier',
  }
  /** Which fish placed the 魚 on each cell. */
  const owner: Partial<Record<WaterCellId, string>> = {}

  const fish: Fish[] = scenario.fish.map((f) => ({
    id: f.id,
    phase: 'pending',
    cell: null,
    nextAttempt: 0,
    enteringSince: 0,
    due: f.enterTick,
    action: { kind: 'edge', cell: 'C', from: 'entry' },
  }))

  const inputTicks = [
    ...scenario.fish.map((f) => f.enterTick),
    ...scenario.placeSoldier.map((a) => a.tick),
    ...scenario.removeSoldier.map((a) => a.tick),
  ]
  const end = (inputTicks.length ? Math.max(...inputTicks) : 0) + horizon

  const frames: Frame[] = []
  let events: TraceEvent[] = []
  const log = (actor: string, text: string, cell?: CellId, highlight = false) =>
    events.push({ actor, text, ...(cell ? { cell } : {}), ...(highlight ? { highlight } : {}) })

  const schedule = (f: Fish, due: number | null, action: Action | null) => {
    f.due = due
    f.action = action
  }

  const clearFish = (cell: WaterCellId) => {
    marks[cell] = null
    delete owner[cell]
  }

  function atEdge(f: Fish, t: number, cell: CellId, from: 'entry' | 'walk' | 'centre') {
    const where =
      from === 'entry'
        ? '進場，踩上 C 邊緣'
        : from === 'centre'
          ? `從 ${f.cell} 中央走半格到 ${cell} 邊緣`
          : `走到 ${cell} 邊緣`
    if (cell === 'Y') {
      f.phase = 'arrived'
      f.cell = 'Y'
      schedule(f, null, null)
      log(f.id, `${where}，走上 Y，失敗`, undefined, true)
      return
    }
    if (isWater(cell) && marks[cell] === null) {
      marks[cell] = 'occupy'
      f.phase = 'entering'
      f.cell = cell
      f.enteringSince = t
      schedule(f, t + ENTER_TICKS, { kind: 'entered' })
      log(f.id, `${where}；${cell} 無字，放上占並開始入水（${ENTER_TICKS} tick）`, cell)
      return
    }
    const why = isWater(cell) ? `${cell} 有${MARK_LABEL[marks[cell]!]}` : `${cell} 是陸地`
    f.phase = 'walking'
    f.cell = cell
    schedule(f, t + WALK_TICKS, { kind: 'edge', cell: moveOrder(cell)[0]!, from: 'walk' })
    log(f.id, `${where}；${why}，走上 ${cell}`, cell)
  }

  function entered(f: Fish, t: number) {
    const cell = f.cell as WaterCellId
    marks[cell] = 'fish'
    owner[cell] = f.id
    f.phase = 'inWater'
    f.nextAttempt = t + ATTEMPT_TICKS
    schedule(f, f.nextAttempt, { kind: 'attempt' })
    log(f.id, `入水完成，${cell} 的占換成魚`, cell)
  }

  function wait(f: Fish, t: number, reason: string) {
    f.phase = 'waiting'
    f.retryAt = t + ATTEMPT_TICKS
    f.nextAttempt = f.retryAt
    schedule(f, f.retryAt, { kind: 'attempt' })
    log(f.id, `嘗試：${reason}，${ATTEMPT_TICKS} tick 後重試`, f.cell ?? undefined)
  }

  function attempt(f: Fish, t: number) {
    const cell = f.cell as WaterCellId
    f.retryAt = undefined
    const own = marks[cell]
    if (own !== 'fish') {
      return wait(f, t, own ? `${cell} 上是${MARK_LABEL[own]}不是魚` : `${cell} 沒有魚`)
    }
    const blocked: string[] = []
    for (const next of moveOrder(cell)) {
      if (isWater(next)) {
        const mark = marks[next]
        if (mark !== null) {
          blocked.push(`${next} 有${MARK_LABEL[mark]}`)
          continue
        }
        const taken = owner[cell] !== f.id ? owner[cell] : undefined
        clearFish(cell)
        f.phase = 'swimming'
        f.target = next
        f.nextAttempt = t + ATTEMPT_TICKS
        schedule(f, t + 1, { kind: 'arrive' })
        log(
          f.id,
          `嘗試游動 ${cell} → ${next}：${cell} 有魚、${next} 無字，判定通過；` +
            (taken ? `領走 ${taken} 給的魚` : `去除 ${cell} 的魚`),
          cell,
          taken !== undefined,
        )
        return
      }
      clearFish(cell)
      f.phase = 'walking'
      f.cell = next
      schedule(f, t + HALF_WALK_TICKS, { kind: 'edge', cell: moveOrder(next)[0]!, from: 'centre' })
      const reason = blocked.length ? `${blocked.join('、')}，` : ''
      log(f.id, `嘗試：${reason}出水到 ${next} 的中央；去除 ${cell} 的魚`, cell, true)
      return
    }
    wait(f, t, `${blocked.join('、')}，無處可去`)
  }

  function arrive(f: Fish) {
    const to = f.target!
    f.cell = to
    f.target = undefined
    f.phase = 'inWater'
    schedule(f, f.nextAttempt, { kind: 'attempt' })
    const mark = marks[to]
    if (mark === null) {
      marks[to] = 'fish'
      owner[to] = f.id
      log(f.id, `游到 ${to}，給 ${to} 一個魚`, to)
    } else {
      log(f.id, `游到 ${to}，但 ${to} 上已經是${MARK_LABEL[mark]}，魚沒有放上`, to, true)
    }
  }

  function player(t: number) {
    for (const a of scenario.placeSoldier.filter((p) => p.tick === t)) {
      const mark = marks[a.cell]
      if (mark === null) {
        marks[a.cell] = 'soldier'
        log('player', `把兵放上 ${a.cell}`, a.cell)
      } else {
        log('player', `想在 ${a.cell} 下兵，但 ${a.cell} 已有${MARK_LABEL[mark]}，無效`, a.cell)
      }
    }
    for (const a of scenario.removeSoldier.filter((p) => p.tick === t)) {
      if (marks[a.cell] === 'soldier') {
        marks[a.cell] = null
        log('player', `拿起 ${a.cell} 上的兵`, a.cell)
      } else {
        log('player', `想拿起 ${a.cell} 上的兵，但那裡沒有兵，無效`, a.cell)
      }
    }
  }

  const snapshot = (t: number): EnemyState[] =>
    fish.map((f) => {
      const e: EnemyState = { id: f.id, phase: f.phase, cell: f.cell }
      if (f.phase === 'swimming' && f.target) e.target = f.target
      if (f.phase === 'entering') e.progress = { done: t - f.enteringSince, total: ENTER_TICKS }
      if (f.phase === 'waiting' && f.retryAt !== undefined) e.retryAt = f.retryAt
      return e
    })

  const playerTicks = new Set([
    ...scenario.placeSoldier.map((a) => a.tick),
    ...scenario.removeSoldier.map((a) => a.tick),
  ])

  for (;;) {
    const dues = fish.flatMap((f) => (f.due === null ? [] : [f.due]))
    const t = Math.min(...dues, ...[...playerTicks])
    if (!Number.isFinite(t) || t > end) break
    playerTicks.delete(t)
    events = []
    for (const f of fish) {
      if (f.due !== t || !f.action) continue
      const action = f.action
      if (action.kind === 'edge') atEdge(f, t, action.cell, action.from)
      else if (action.kind === 'entered') entered(f, t)
      else if (action.kind === 'arrive') arrive(f)
      else attempt(f, t)
    }
    player(t)
    frames.push({
      tick: t,
      cells: {
        A: { mark: marks.A },
        B: { mark: marks.B },
        C: { mark: marks.C },
        X: { mark: marks.X },
        Y: { mark: marks.Y },
      },
      enemies: snapshot(t),
      events,
    })
  }

  return { title: '模擬', description: '', assumptions: [], frames }
}
