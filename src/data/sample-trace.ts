/** A hand-written trace showing one race: a 兵 lands first, then the stuck state moves on. */
import type { CellState, EnemyState, Frame, MarkKind, Trace } from '../trace/types'

const cell = (mark: MarkKind | null = null): CellState => ({ mark })
const pending = (id: string): EnemyState => ({ id, phase: 'pending', cell: null })

const frames: Frame[] = [
  {
    tick: 0,
    cells: { A: cell(), B: cell(), C: cell('occupy') },
    enemies: [
      { id: 'E1', phase: 'stealthing', cell: 'C', progress: { done: 0, total: 8 } },
      pending('E2'),
    ],
    events: [{ actor: 'E1', cell: 'C', text: '進入 C；C 無標號，放上占並開始隱身（8 tick）' }],
  },
  {
    tick: 8,
    cells: { A: cell(), B: cell(), C: cell('fish') },
    enemies: [{ id: 'E1', phase: 'hidden', cell: 'C' }, pending('E2')],
    events: [{ actor: 'E1', cell: 'C', text: '隱身完成，C 的占換成魚' }],
  },
  {
    tick: 128,
    cells: { A: cell(), B: cell('soldier'), C: cell() },
    enemies: [{ id: 'E1', phase: 'shuttling', cell: 'C', target: 'B' }, pending('E2')],
    events: [
      {
        actor: 'E1',
        cell: 'C',
        text: '嘗試穿梭 C → B：C 有魚、自身隱身、B 無標號，判定通過；去除 C 的魚',
      },
      { actor: 'player', cell: 'B', text: '判定之後、E1 給 B 魚之前，把兵放上 B' },
    ],
  },
  {
    tick: 129,
    cells: { A: cell(), B: cell('soldier'), C: cell() },
    enemies: [{ id: 'E1', phase: 'hidden', cell: 'B' }, pending('E2')],
    events: [
      {
        actor: 'E1',
        cell: 'B',
        text: '抵達 B 並隱身，但 B 上已經是兵，魚沒有放上',
        highlight: true,
      },
    ],
  },
  {
    tick: 135,
    cells: { A: cell(), B: cell(), C: cell() },
    enemies: [{ id: 'E1', phase: 'hidden', cell: 'B' }, pending('E2')],
    events: [
      { actor: 'player', cell: 'B', text: '拿起 B 上的兵' },
      { actor: 'note', cell: 'B', text: 'B 有隱身敵人，卻沒有魚' },
    ],
  },
  {
    tick: 150,
    cells: { A: cell(), B: cell(), C: cell('occupy') },
    enemies: [
      { id: 'E1', phase: 'hidden', cell: 'B' },
      { id: 'E2', phase: 'stealthing', cell: 'C', progress: { done: 0, total: 8 } },
    ],
    events: [{ actor: 'E2', cell: 'C', text: '進入 C；C 無標號，放上占並開始隱身（8 tick）' }],
  },
  {
    tick: 158,
    cells: { A: cell(), B: cell(), C: cell('fish') },
    enemies: [
      { id: 'E1', phase: 'hidden', cell: 'B' },
      { id: 'E2', phase: 'hidden', cell: 'C' },
    ],
    events: [{ actor: 'E2', cell: 'C', text: '隱身完成，C 的占換成魚' }],
  },
  {
    tick: 248,
    cells: { A: cell(), B: cell(), C: cell('fish') },
    enemies: [
      { id: 'E1', phase: 'waiting', cell: 'B', retryAt: 368 },
      { id: 'E2', phase: 'hidden', cell: 'C' },
    ],
    events: [
      { actor: 'E1', cell: 'B', text: '嘗試穿梭 B → A：B 沒有魚，判定失敗，120 tick 後重試' },
    ],
  },
  {
    tick: 278,
    cells: { A: cell(), B: cell(), C: cell() },
    enemies: [
      { id: 'E1', phase: 'waiting', cell: 'B', retryAt: 368 },
      { id: 'E2', phase: 'shuttling', cell: 'C', target: 'B' },
    ],
    events: [
      {
        actor: 'E2',
        cell: 'C',
        text: '嘗試穿梭 C → B：C 有魚、自身隱身、B 無標號（卡在 B 的 E1 不算標號），判定通過；去除 C 的魚',
      },
    ],
  },
  {
    tick: 279,
    cells: { A: cell(), B: cell('fish'), C: cell() },
    enemies: [
      { id: 'E1', phase: 'waiting', cell: 'B', retryAt: 368 },
      { id: 'E2', phase: 'hidden', cell: 'B' },
    ],
    events: [
      { actor: 'E2', cell: 'B', text: '抵達 B 並隱身，給 B 一個魚' },
      { actor: 'note', cell: 'B', text: 'B 有兩名隱身敵人，只有一個魚' },
    ],
  },
  {
    tick: 368,
    cells: { A: cell(), B: cell(), C: cell() },
    enemies: [
      { id: 'E1', phase: 'shuttling', cell: 'B', target: 'A' },
      { id: 'E2', phase: 'hidden', cell: 'B' },
    ],
    events: [
      {
        actor: 'E1',
        cell: 'B',
        text: '重試穿梭 B → A：B 有魚（E2 給的）、A 無標號，判定通過；E1 領走這個魚',
        highlight: true,
      },
    ],
  },
  {
    tick: 369,
    cells: { A: cell('fish'), B: cell(), C: cell() },
    enemies: [
      { id: 'E1', phase: 'hidden', cell: 'A' },
      { id: 'E2', phase: 'hidden', cell: 'B' },
    ],
    events: [{ actor: 'E1', cell: 'A', text: '抵達 A 並隱身，給 A 一個魚' }],
  },
  {
    tick: 398,
    cells: { A: cell('fish'), B: cell(), C: cell() },
    enemies: [
      { id: 'E1', phase: 'hidden', cell: 'A' },
      { id: 'E2', phase: 'waiting', cell: 'B', retryAt: 518 },
    ],
    events: [
      { actor: 'E2', cell: 'B', text: '嘗試穿梭 B → A：B 沒有魚，判定失敗，120 tick 後重試' },
      { actor: 'note', cell: 'B', text: '卡死的對象從 E1 轉移到 E2' },
    ],
  },
]

export const sampleTrace: Trace = {
  title: '範例：兵搶先落格',
  description:
    '兩名敵人與一次玩家介入。E1 穿梭時玩家的兵搶先落在目的格，E1 因此卡死；之後 E2 帶來的魚被 E1 領走，卡死的對象轉移到 E2。',
  assumptions: [
    '穿梭在 t 判定通過並去除原格的魚，於 t+1 給目的格魚；兵在這 1 tick 的空窗內放上（0001#2）',
    '穿梭嘗試時點為隱身完成後每 120 tick 一次，不因抵達新格而重新起算（0001#2）',
    '玩家放上的標號就是兵（0001#6）',
    'E1 抵達 A 後向上堵死；之後是否往回穿梭到 B 尚未決定，範例停在 t=398（0001#3）',
  ],
  frames,
}
