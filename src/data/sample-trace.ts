/** A hand-written trace showing one race: a 兵 lands first, then the stuck state moves on to another fish. */
import type { CellState, EnemyState, Frame, MarkKind, Trace } from '../trace/types'

const cell = (mark: MarkKind | null = null): CellState => ({ mark })
const soldier = cell('soldier')
const pending = (id: string): EnemyState => ({ id, phase: 'pending', cell: null })

const frames: Frame[] = [
  {
    tick: 0,
    cells: { A: cell(), B: cell(), C: cell('occupy'), X: soldier, Y: soldier },
    enemies: [
      { id: 'F1', phase: 'entering', cell: 'C', progress: { done: 0, total: 8 } },
      pending('F2'),
    ],
    events: [
      { actor: 'F1', cell: 'C', text: '從 X 來到 C 前；C 無字，放上占並開始入水（8 tick）' },
    ],
  },
  {
    tick: 8,
    cells: { A: cell(), B: cell(), C: cell('fish'), X: soldier, Y: soldier },
    enemies: [{ id: 'F1', phase: 'inWater', cell: 'C' }, pending('F2')],
    events: [{ actor: 'F1', cell: 'C', text: '入水完成，C 的占換成魚' }],
  },
  {
    tick: 128,
    cells: { A: cell(), B: cell('soldier'), C: cell(), X: soldier, Y: soldier },
    enemies: [{ id: 'F1', phase: 'swimming', cell: 'C', target: 'B' }, pending('F2')],
    events: [
      {
        actor: 'F1',
        cell: 'C',
        text: '嘗試游動 C → B：C 有魚、B 無字，判定通過；去除 C 的魚',
      },
      { actor: 'player', cell: 'B', text: '判定之後、F1 給 B 魚之前，把兵放上 B' },
    ],
  },
  {
    tick: 129,
    cells: { A: cell(), B: cell('soldier'), C: cell(), X: soldier, Y: soldier },
    enemies: [{ id: 'F1', phase: 'inWater', cell: 'B' }, pending('F2')],
    events: [
      {
        actor: 'F1',
        cell: 'B',
        text: '游到 B，但 B 上已經是兵，魚沒有放上',
        highlight: true,
      },
    ],
  },
  {
    tick: 135,
    cells: { A: cell(), B: cell(), C: cell(), X: soldier, Y: soldier },
    enemies: [{ id: 'F1', phase: 'inWater', cell: 'B' }, pending('F2')],
    events: [
      { actor: 'player', cell: 'B', text: '拿起 B 上的兵' },
      { actor: 'note', cell: 'B', text: 'B 有水中的魚，卻沒有魚字' },
    ],
  },
  {
    tick: 150,
    cells: { A: cell(), B: cell(), C: cell('occupy'), X: soldier, Y: soldier },
    enemies: [
      { id: 'F1', phase: 'inWater', cell: 'B' },
      { id: 'F2', phase: 'entering', cell: 'C', progress: { done: 0, total: 8 } },
    ],
    events: [
      { actor: 'F2', cell: 'C', text: '從 X 來到 C 前；C 無字，放上占並開始入水（8 tick）' },
    ],
  },
  {
    tick: 158,
    cells: { A: cell(), B: cell(), C: cell('fish'), X: soldier, Y: soldier },
    enemies: [
      { id: 'F1', phase: 'inWater', cell: 'B' },
      { id: 'F2', phase: 'inWater', cell: 'C' },
    ],
    events: [{ actor: 'F2', cell: 'C', text: '入水完成，C 的占換成魚' }],
  },
  {
    tick: 248,
    cells: { A: cell(), B: cell(), C: cell('fish'), X: soldier, Y: soldier },
    enemies: [
      { id: 'F1', phase: 'waiting', cell: 'B', retryAt: 368 },
      { id: 'F2', phase: 'inWater', cell: 'C' },
    ],
    events: [
      { actor: 'F1', cell: 'B', text: '嘗試游動：B 沒有魚，連後退、出水都不行，120 tick 後重試' },
    ],
  },
  {
    tick: 278,
    cells: { A: cell(), B: cell(), C: cell(), X: soldier, Y: soldier },
    enemies: [
      { id: 'F1', phase: 'waiting', cell: 'B', retryAt: 368 },
      { id: 'F2', phase: 'swimming', cell: 'C', target: 'B' },
    ],
    events: [
      {
        actor: 'F2',
        cell: 'C',
        text: '嘗試游動 C → B：C 有魚、B 無字（卡在 B 的 F1 不算字），判定通過；去除 C 的魚',
      },
    ],
  },
  {
    tick: 279,
    cells: { A: cell(), B: cell('fish'), C: cell(), X: soldier, Y: soldier },
    enemies: [
      { id: 'F1', phase: 'waiting', cell: 'B', retryAt: 368 },
      { id: 'F2', phase: 'inWater', cell: 'B' },
    ],
    events: [
      { actor: 'F2', cell: 'B', text: '游到 B，給 B 一個魚' },
      { actor: 'note', cell: 'B', text: 'B 的水中有兩條魚，只有一個魚字' },
    ],
  },
  {
    tick: 368,
    cells: { A: cell(), B: cell(), C: cell(), X: soldier, Y: soldier },
    enemies: [
      { id: 'F1', phase: 'swimming', cell: 'B', target: 'A' },
      { id: 'F2', phase: 'inWater', cell: 'B' },
    ],
    events: [
      {
        actor: 'F1',
        cell: 'B',
        text: '重試游動 B → A：B 有魚（F2 給的）、A 無字，判定通過；F1 領走這個魚',
        highlight: true,
      },
    ],
  },
  {
    tick: 369,
    cells: { A: cell('fish'), B: cell(), C: cell(), X: soldier, Y: soldier },
    enemies: [
      { id: 'F1', phase: 'inWater', cell: 'A' },
      { id: 'F2', phase: 'inWater', cell: 'B' },
    ],
    events: [{ actor: 'F1', cell: 'A', text: '游到 A，給 A 一個魚' }],
  },
  {
    tick: 398,
    cells: { A: cell('fish'), B: cell(), C: cell(), X: soldier, Y: soldier },
    enemies: [
      { id: 'F1', phase: 'inWater', cell: 'A' },
      { id: 'F2', phase: 'waiting', cell: 'B', retryAt: 518 },
    ],
    events: [
      { actor: 'F2', cell: 'B', text: '嘗試游動：B 沒有魚，連後退、出水都不行，120 tick 後重試' },
      { actor: 'note', cell: 'B', text: '卡死的對象從 F1 轉移到 F2' },
    ],
  },
]

export const sampleTrace: Trace = {
  title: '範例：兵搶先落格',
  description:
    '兩條魚與一次玩家介入。F1 游動時玩家的兵搶先落在目的格，F1 因此卡死；之後 F2 帶來的魚被 F1 領走，卡死的對象轉移到 F2。',
  assumptions: [
    '情節沿用 0001 的範例，只換成新的地圖與術語；後退、出水與抵達目的地留待 0002#5 改寫',
    '範例停在 t=398；之後 F1 在 A 的下一次嘗試會後退到無字的 B',
  ],
  frames,
}
