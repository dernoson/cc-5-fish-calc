/** Display text for trace values. */
import type { CellKind, EnemyPhase, MarkKind } from './types'

export const PHASE_LABEL: Record<EnemyPhase, string> = {
  pending: '未進場',
  walking: '行走',
  entering: '入水中',
  inWater: '水中',
  swimming: '游動中',
  waiting: '等待重試',
  arrived: '抵達目的地',
}

export const MARK_LABEL: Record<MarkKind | 'none', string> = {
  fish: '魚',
  soldier: '兵',
  occupy: '占',
  none: '無標號',
}

export const KIND_LABEL: Record<CellKind, string> = {
  water: '水域',
  land: '陸地',
}
