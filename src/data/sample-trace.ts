/** A hand-written trace showing one race: a player mark lands first, then the stuck state moves on. */
import type { CellState, EnemyState, Frame, MarkKind, Trace } from '../trace/types'

const cell = (mark: MarkKind | null = null, locked = false): CellState => ({ mark, locked })
const pending = (id: string): EnemyState => ({ id, phase: 'pending', cell: null })

const frames: Frame[] = [
  {
    tick: 0,
    cells: { A: cell(), B: cell(), C: cell(null, true) },
    enemies: [
      { id: 'E1', phase: 'stealthing', cell: 'C', progress: { done: 0, total: 8 } },
      pending('E2'),
    ],
    events: [{ actor: 'E1', cell: 'C', text: '進入 C；C 無標號，鎖定 C 並開始隱身（8 tick）' }],
  },
  {
    tick: 8,
    cells: { A: cell(), B: cell(), C: cell('enemy') },
    enemies: [{ id: 'E1', phase: 'hidden', cell: 'C' }, pending('E2')],
    events: [{ actor: 'E1', cell: 'C', text: '隱身完成，給 C 一個敵人標號' }],
  },
  {
    tick: 20,
    cells: { A: cell(), B: cell(), C: cell() },
    enemies: [{ id: 'E1', phase: 'shuttling', cell: 'C', target: 'B' }, pending('E2')],
    events: [{ actor: 'E1', cell: 'C', text: 'C 有敵人標號，開始穿梭 C → B；去除 C 的標號' }],
  },
  {
    tick: 23,
    cells: { A: cell(), B: cell('player'), C: cell() },
    enemies: [{ id: 'E1', phase: 'shuttling', cell: 'C', target: 'B' }, pending('E2')],
    events: [{ actor: 'player', cell: 'B', text: '在 E1 給 B 標號的前一 tick，把玩家標號放上 B' }],
  },
  {
    tick: 24,
    cells: { A: cell(), B: cell('player'), C: cell() },
    enemies: [{ id: 'E1', phase: 'hidden', cell: 'B' }, pending('E2')],
    events: [
      {
        actor: 'E1',
        cell: 'B',
        text: '抵達 B 並隱身，但 B 上已是玩家標號，敵人標號沒有放上',
        highlight: true,
      },
    ],
  },
  {
    tick: 30,
    cells: { A: cell(), B: cell(), C: cell() },
    enemies: [{ id: 'E1', phase: 'hidden', cell: 'B' }, pending('E2')],
    events: [
      { actor: 'player', cell: 'B', text: '拿起 B 上的玩家標號' },
      { actor: 'note', cell: 'B', text: 'B 有隱身敵人，卻沒有敵人標號' },
    ],
  },
  {
    tick: 36,
    cells: { A: cell(), B: cell(), C: cell() },
    enemies: [{ id: 'E1', phase: 'waiting', cell: 'B', retryAt: 156 }, pending('E2')],
    events: [{ actor: 'E1', cell: 'B', text: '嘗試穿梭 B → A；B 沒有敵人標號，120 tick 後重試' }],
  },
  {
    tick: 50,
    cells: { A: cell(), B: cell(), C: cell(null, true) },
    enemies: [
      { id: 'E1', phase: 'waiting', cell: 'B', retryAt: 156 },
      { id: 'E2', phase: 'stealthing', cell: 'C', progress: { done: 0, total: 8 } },
    ],
    events: [{ actor: 'E2', cell: 'C', text: '進入 C；C 無標號，鎖定 C 並開始隱身（8 tick）' }],
  },
  {
    tick: 58,
    cells: { A: cell(), B: cell(), C: cell('enemy') },
    enemies: [
      { id: 'E1', phase: 'waiting', cell: 'B', retryAt: 156 },
      { id: 'E2', phase: 'hidden', cell: 'C' },
    ],
    events: [{ actor: 'E2', cell: 'C', text: '隱身完成，給 C 一個敵人標號' }],
  },
  {
    tick: 70,
    cells: { A: cell(), B: cell(), C: cell() },
    enemies: [
      { id: 'E1', phase: 'waiting', cell: 'B', retryAt: 156 },
      { id: 'E2', phase: 'shuttling', cell: 'C', target: 'B' },
    ],
    events: [{ actor: 'E2', cell: 'C', text: '開始穿梭 C → B；去除 C 的標號' }],
  },
  {
    tick: 74,
    cells: { A: cell(), B: cell('enemy'), C: cell() },
    enemies: [
      { id: 'E1', phase: 'waiting', cell: 'B', retryAt: 156 },
      { id: 'E2', phase: 'hidden', cell: 'B' },
    ],
    events: [
      { actor: 'E2', cell: 'B', text: '抵達 B 並隱身，給 B 一個敵人標號' },
      { actor: 'note', cell: 'B', text: 'B 有兩名隱身敵人，只有一個敵人標號' },
    ],
  },
  {
    tick: 156,
    cells: { A: cell(), B: cell(), C: cell() },
    enemies: [
      { id: 'E1', phase: 'shuttling', cell: 'B', target: 'A' },
      { id: 'E2', phase: 'hidden', cell: 'B' },
    ],
    events: [
      {
        actor: 'E1',
        cell: 'B',
        text: '重試穿梭；B 有敵人標號（E2 給的），E1 領走它並穿梭 B → A',
        highlight: true,
      },
    ],
  },
  {
    tick: 160,
    cells: { A: cell('enemy'), B: cell(), C: cell() },
    enemies: [
      { id: 'E1', phase: 'hidden', cell: 'A' },
      { id: 'E2', phase: 'hidden', cell: 'B' },
    ],
    events: [{ actor: 'E1', cell: 'A', text: '抵達 A 並隱身，給 A 一個敵人標號' }],
  },
  {
    tick: 170,
    cells: { A: cell('enemy'), B: cell(), C: cell() },
    enemies: [
      { id: 'E1', phase: 'hidden', cell: 'A' },
      { id: 'E2', phase: 'waiting', cell: 'B', retryAt: 290 },
    ],
    events: [
      { actor: 'E2', cell: 'B', text: '嘗試穿梭 B → A；B 沒有敵人標號，120 tick 後重試' },
      { actor: 'note', cell: 'B', text: '卡死的對象從 E1 轉移到 E2' },
    ],
  },
]

export const sampleTrace: Trace = {
  title: '範例：玩家標號搶先落格',
  description:
    '兩名敵人與一次玩家標號介入。E1 穿梭時玩家標號搶先落在目的格，E1 因此卡死；之後 E2 帶來的敵人標號被 E1 領走，卡死的對象轉移到 E2。',
  assumptions: [
    '穿梭耗時 4 tick，敵人在第 4 tick 給目的格標號',
    '隱身完成後 12 tick 嘗試穿梭',
    'E2 抵達 B 後的第一次穿梭嘗試晚於 E1 的重試（t=170）',
    'E1 抵達 A 之後是否離開地圖尚未決定，範例停在 t=170',
  ],
  frames,
}
