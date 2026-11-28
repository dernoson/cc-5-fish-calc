/** The hand-derived four-fish trace from plan 0002, kept as the simulator's reference answer. */
import type { CellId, Frame, MarkKind, WaterCellId } from '../../src/trace/types'

/** A fish as written by hand in plan 0002, which still had a `waiting` phase. */
type HandEnemy = {
  id: string
  phase: string
  cell: CellId | null
  target?: WaterCellId
  progress?: { done: number; total: number }
  retryAt?: number
}

/** A frame as written by hand in plan 0002, with its narration kept as plain text. */
type HandFrame = Omit<Frame, 'events' | 'enemies'> & {
  enemies: HandEnemy[]
  events: { actor: string; text: string; cell?: string; highlight?: boolean }[]
}

type Mark = MarkKind | null

/** Marks on A, B, C; X and Y always hold our 兵. */
const cells = (a: Mark, b: Mark, c: Mark): Frame['cells'] => ({
  A: { mark: a },
  B: { mark: b },
  C: { mark: c },
  X: { mark: 'soldier' },
  Y: { mark: 'soldier' },
})

const pending = (id: string): HandEnemy => ({ id, phase: 'pending', cell: null })
const entering = (id: string, cell: WaterCellId): HandEnemy => ({
  id,
  phase: 'entering',
  cell,
  progress: { done: 0, total: 8 },
})
const inWater = (id: string, cell: WaterCellId): HandEnemy => ({ id, phase: 'inWater', cell })
const swimming = (id: string, cell: WaterCellId, target: WaterCellId): HandEnemy => ({
  id,
  phase: 'swimming',
  cell,
  target,
})
const waiting = (id: string, cell: WaterCellId, retryAt: number): HandEnemy => ({
  id,
  phase: 'waiting',
  cell,
  retryAt,
})
const walking = (id: string, cell: HandEnemy['cell']): HandEnemy => ({
  id,
  phase: 'walking',
  cell,
})
const arrived = (id: string): HandEnemy => ({ id, phase: 'arrived', cell: 'Y' })

const P2 = pending('F2')
const P3 = pending('F3')
const P4 = pending('F4')

const frames: HandFrame[] = [
  {
    tick: 0,
    cells: cells(null, null, 'occupy'),
    enemies: [entering('F1', 'C'), P2, P3, P4],
    events: [
      { actor: 'F1', cell: 'C', text: '進場，踩上 C 邊緣；C 無字，放上占並開始入水（8 tick）' },
    ],
  },
  {
    tick: 8,
    cells: cells(null, null, 'fish'),
    enemies: [inWater('F1', 'C'), P2, P3, P4],
    events: [{ actor: 'F1', cell: 'C', text: '入水完成，C 的占換成魚；之後每 120 tick 嘗試一次' }],
  },
  {
    tick: 128,
    cells: cells(null, 'soldier', null),
    enemies: [swimming('F1', 'C', 'B'), P2, P3, P4],
    events: [
      { actor: 'F1', cell: 'C', text: '嘗試游動 C → B：C 有魚、B 無字，判定通過；去除 C 的魚' },
      { actor: 'player', cell: 'B', text: '判定之後、F1 給 B 魚之前，把兵放上 B' },
    ],
  },
  {
    tick: 129,
    cells: cells(null, 'soldier', null),
    enemies: [inWater('F1', 'B'), P2, P3, P4],
    events: [
      { actor: 'F1', cell: 'B', text: '游到 B，但 B 上已經是兵，魚沒有放上', highlight: true },
    ],
  },
  {
    tick: 135,
    cells: cells(null, null, null),
    enemies: [inWater('F1', 'B'), P2, P3, P4],
    events: [
      { actor: 'player', cell: 'B', text: '拿起 B 上的兵' },
      { actor: 'note', cell: 'B', text: 'B 有水中的魚，卻沒有魚字' },
    ],
  },
  {
    tick: 150,
    cells: cells(null, null, 'occupy'),
    enemies: [inWater('F1', 'B'), entering('F2', 'C'), P3, P4],
    events: [
      { actor: 'F2', cell: 'C', text: '進場，踩上 C 邊緣；C 無字，放上占並開始入水（8 tick）' },
    ],
  },
  {
    tick: 158,
    cells: cells(null, null, 'fish'),
    enemies: [inWater('F1', 'B'), inWater('F2', 'C'), P3, P4],
    events: [{ actor: 'F2', cell: 'C', text: '入水完成，C 的占換成魚' }],
  },
  {
    tick: 248,
    cells: cells(null, null, 'fish'),
    enemies: [waiting('F1', 'B', 368), inWater('F2', 'C'), P3, P4],
    events: [{ actor: 'F1', cell: 'B', text: '嘗試：B 沒有魚，游動、後退都不行，120 tick 後重試' }],
  },
  {
    tick: 278,
    cells: cells(null, null, null),
    enemies: [waiting('F1', 'B', 368), swimming('F2', 'C', 'B'), P3, P4],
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
    cells: cells(null, 'fish', null),
    enemies: [waiting('F1', 'B', 368), inWater('F2', 'B'), P3, P4],
    events: [
      { actor: 'F2', cell: 'B', text: '游到 B，給 B 一個魚' },
      { actor: 'note', cell: 'B', text: 'B 的水中有兩條魚，只有一個魚字' },
    ],
  },
  {
    tick: 368,
    cells: cells(null, null, null),
    enemies: [swimming('F1', 'B', 'A'), inWater('F2', 'B'), P3, P4],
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
    cells: cells('fish', null, null),
    enemies: [inWater('F1', 'A'), inWater('F2', 'B'), P3, P4],
    events: [{ actor: 'F1', cell: 'A', text: '游到 A，給 A 一個魚' }],
  },
  {
    tick: 398,
    cells: cells('fish', null, null),
    enemies: [inWater('F1', 'A'), waiting('F2', 'B', 518), P3, P4],
    events: [
      { actor: 'F2', cell: 'B', text: '嘗試：B 沒有魚，120 tick 後重試' },
      { actor: 'note', cell: 'B', text: '卡死的對象從 F1 轉移到 F2' },
    ],
  },
  {
    tick: 420,
    cells: cells('fish', null, 'occupy'),
    enemies: [inWater('F1', 'A'), waiting('F2', 'B', 518), entering('F3', 'C'), P4],
    events: [
      { actor: 'F3', cell: 'C', text: '進場，踩上 C 邊緣；C 無字，放上占並開始入水（8 tick）' },
    ],
  },
  {
    tick: 428,
    cells: cells('fish', null, 'fish'),
    enemies: [inWater('F1', 'A'), waiting('F2', 'B', 518), inWater('F3', 'C'), P4],
    events: [{ actor: 'F3', cell: 'C', text: '入水完成，C 的占換成魚' }],
  },
  {
    tick: 480,
    cells: cells('fish', 'soldier', 'fish'),
    enemies: [inWater('F1', 'A'), waiting('F2', 'B', 518), inWater('F3', 'C'), P4],
    events: [{ actor: 'player', cell: 'B', text: '把兵放上 B，之後不再拿起' }],
  },
  {
    tick: 488,
    cells: cells(null, 'soldier', 'fish'),
    enemies: [walking('F1', 'D'), waiting('F2', 'B', 518), inWater('F3', 'C'), P4],
    events: [
      {
        actor: 'F1',
        cell: 'A',
        text: '嘗試：往 Y 有兵，後退的 B 也有兵，於是出水，直接站在 D 的中央；去除 A 的魚',
        highlight: true,
      },
    ],
  },
  {
    tick: 497,
    cells: cells('occupy', 'soldier', 'fish'),
    enemies: [entering('F1', 'A'), waiting('F2', 'B', 518), inWater('F3', 'C'), P4],
    events: [
      {
        actor: 'F1',
        cell: 'A',
        text: '從 D 中央走半格到 A 邊緣；A 無字，放上占並開始入水（8 tick）',
      },
    ],
  },
  {
    tick: 505,
    cells: cells('fish', 'soldier', 'fish'),
    enemies: [inWater('F1', 'A'), waiting('F2', 'B', 518), inWater('F3', 'C'), P4],
    events: [
      {
        actor: 'F1',
        cell: 'A',
        text: '入水完成，A 的占換成魚；游動週期從這裡重新起算，下次嘗試在 t=625',
      },
    ],
  },
  {
    tick: 518,
    cells: cells('fish', 'soldier', 'fish'),
    enemies: [inWater('F1', 'A'), waiting('F2', 'B', 638), inWater('F3', 'C'), P4],
    events: [{ actor: 'F2', cell: 'B', text: '嘗試：B 上是兵不是魚，120 tick 後重試' }],
  },
  {
    tick: 520,
    cells: cells('fish', 'soldier', 'fish'),
    enemies: [inWater('F1', 'A'), waiting('F2', 'B', 638), inWater('F3', 'C'), walking('F4', 'C')],
    events: [{ actor: 'F4', cell: 'C', text: '進場，踩上 C 邊緣；C 有魚，無法入水，走上 C' }],
  },
  {
    tick: 538,
    cells: cells('fish', 'soldier', 'fish'),
    enemies: [inWater('F1', 'A'), waiting('F2', 'B', 638), inWater('F3', 'C'), walking('F4', 'B')],
    events: [{ actor: 'F4', cell: 'B', text: '走到 B 邊緣；B 有兵，走上 B' }],
  },
  {
    tick: 548,
    cells: cells('fish', 'soldier', null),
    enemies: [inWater('F1', 'A'), waiting('F2', 'B', 638), walking('F3', 'D'), walking('F4', 'B')],
    events: [
      {
        actor: 'F3',
        cell: 'C',
        text: '嘗試：B 有兵，改選同距離的陸地 D，出水到 D 的中央；去除 C 的魚',
      },
    ],
  },
  {
    tick: 556,
    cells: cells('fish', 'soldier', null),
    enemies: [inWater('F1', 'A'), waiting('F2', 'B', 638), walking('F3', 'D'), walking('F4', 'A')],
    events: [{ actor: 'F4', cell: 'A', text: '走到 A 邊緣；A 有魚（F1 的），走上 A' }],
  },
  {
    tick: 557,
    cells: cells('fish', 'soldier', null),
    enemies: [inWater('F1', 'A'), waiting('F2', 'B', 638), walking('F3', 'A'), walking('F4', 'A')],
    events: [{ actor: 'F3', cell: 'A', text: '從 D 中央走半格到 A 邊緣；A 有魚，走上 A' }],
  },
  {
    tick: 574,
    cells: cells('fish', 'soldier', null),
    enemies: [inWater('F1', 'A'), waiting('F2', 'B', 638), walking('F3', 'A'), arrived('F4')],
    events: [
      { actor: 'F4', text: '走上 Y（兵是字，行走的魚可以踩上去），失敗第 1 次', highlight: true },
    ],
  },
  {
    tick: 575,
    cells: cells('fish', 'soldier', null),
    enemies: [inWater('F1', 'A'), waiting('F2', 'B', 638), arrived('F3'), arrived('F4')],
    events: [
      { actor: 'F3', text: '走上 Y，失敗第 2 次', highlight: true },
      { actor: 'note', text: '運算繼續：F1 下次嘗試在 t=625，F2 在 t=638' },
    ],
  },
]

export const handTrace = {
  title: '範例：四條魚',
  description:
    '玩家的兵搶先落在 F1 的游動目的格，F1 卡死；F2 帶來的魚被 F1 領走，卡死轉移到 F2。之後 B 被兵佔住，F1 後退不成而出水再入水；F4 踩著 B 的兵與 A 的魚走上 Y，出水的 F3 也跟著走上 Y。',
  assumptions: [],
  frames,
}
