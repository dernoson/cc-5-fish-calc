/** Display text for trace values. */
import type { EnemyPhase, MarkKind } from './types'

export const PHASE_LABEL: Record<EnemyPhase, string> = {
  pending: '未進場',
  walking: '行走',
  stealthing: '隱身中',
  hidden: '隱身',
  shuttling: '穿梭',
  waiting: '等待重試',
  exited: '已離開',
}

export const MARK_LABEL: Record<MarkKind | 'none', string> = {
  enemy: '敵人標號',
  player: '玩家標號',
  none: '無標號',
}
