/** Display text for trace values. */
import type { EnemyPhase, MarkKind } from './types'

export const PHASE_LABEL: Record<EnemyPhase, string> = {
  pending: '未進場',
  walking: '行走',
  stealthing: '隱身中',
  hidden: '隱身',
  shuttling: '穿梭',
  waiting: '等待重試',
}

export const MARK_LABEL: Record<MarkKind | 'none', string> = {
  fish: '魚',
  soldier: '兵',
  occupy: '占',
  none: '無標號',
}
