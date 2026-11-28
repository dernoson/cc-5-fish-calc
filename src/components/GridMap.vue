<script setup lang="ts">
/** The six-cell map at one frame: land and water, marks, fish per cell, and missing 魚 marks. */
import { computed } from 'vue'
import { enemiesIn, markDeficit } from '../trace/derive'
import { KIND_LABEL, MARK_LABEL, PHASE_LABEL } from '../trace/labels'
import { CELL_INFO, PRESET_SOLDIER, goalDistance, isWater } from '../trace/map'
import type { CellId, EnemyState, Frame, MarkKind } from '../trace/types'

const props = defineProps<{ frame: Frame }>()

const MARK_CLASS: Record<MarkKind | 'none', string> = {
  fish: 'bg-rose-100 text-rose-800 ring-rose-300',
  soldier: 'bg-indigo-100 text-indigo-800 ring-indigo-300',
  occupy: 'bg-amber-100 text-amber-800 ring-amber-300',
  none: 'bg-white/70 text-slate-500 ring-slate-200',
}

const ROW_START = ['row-start-1', 'row-start-2', 'row-start-3']
const COL_START = ['', 'col-start-1', 'col-start-2', 'col-start-3']

const cells = computed(() =>
  (Object.keys(CELL_INFO) as CellId[]).map((id) => {
    const info = CELL_INFO[id]
    const water = isWater(id) ? id : null
    const mark: MarkKind | 'none' | null = water ? (props.frame.cells[water].mark ?? 'none') : null
    return {
      id,
      kind: info.kind,
      presetSoldier: water !== null && PRESET_SOLDIER.has(water),
      position: `${ROW_START[info.row]} ${COL_START[info.col]}`,
      distance: goalDistance(id),
      mark,
      enemies: enemiesIn(props.frame, id),
      deficit: water ? markDeficit(props.frame, water) : 0,
    }
  }),
)

function enemyDetail(e: EnemyState): string {
  if (e.phase === 'entering' && e.progress) return `${e.progress.done}/${e.progress.total}`
  if (e.phase === 'swimming' && e.target) return `→ ${e.target}`
  if (e.phase === 'waiting' && e.retryAt !== undefined) return `@${e.retryAt}`
  return ''
}
</script>

<template>
  <div class="grid grid-cols-[repeat(3,minmax(0,10rem))] grid-rows-[repeat(3,10rem)] gap-2">
    <section
      v-for="cell in cells"
      :key="cell.id"
      :data-cell="cell.id"
      :data-kind="cell.kind"
      :data-preset-soldier="cell.presetSoldier || undefined"
      :class="[
        cell.position,
        'flex flex-col gap-1.5 rounded-lg border-2 p-2',
        cell.kind === 'water' ? 'bg-sky-50' : 'bg-[#d9b56f]',
        cell.deficit > 0
          ? 'border-red-500'
          : cell.presetSoldier
            ? 'border-indigo-500'
            : 'border-slate-300',
      ]"
    >
      <header class="flex items-baseline justify-between">
        <span class="text-2xl font-bold text-slate-700">{{ cell.id }}</span>
        <span class="text-xs text-slate-500">
          {{ KIND_LABEL[cell.kind] }}
          <span v-if="cell.id === 'Y'" class="font-medium text-red-700">· 目的地</span>
          <span v-if="cell.id === 'X'" class="font-medium text-slate-700">· 入口</span>
        </span>
      </header>

      <p data-testid="distance" class="text-xs text-slate-400">距離 {{ cell.distance }}</p>

      <span
        v-if="cell.mark"
        data-testid="mark"
        :class="[MARK_CLASS[cell.mark], 'self-start rounded px-2 py-0.5 text-xs ring-1']"
        >{{ MARK_LABEL[cell.mark] }}</span
      >

      <ul class="flex flex-1 flex-wrap content-start gap-1">
        <li
          v-for="e in cell.enemies"
          :key="e.id"
          data-testid="enemy"
          class="rounded-full bg-slate-800 px-2 py-0.5 text-xs text-white"
        >
          {{ e.id }} {{ PHASE_LABEL[e.phase] }}
          <span v-if="enemyDetail(e)" class="text-slate-300">{{ enemyDetail(e) }}</span>
        </li>
      </ul>

      <p
        v-if="cell.deficit > 0"
        data-testid="deficit"
        class="rounded bg-red-50 px-2 py-0.5 text-xs font-medium text-red-700"
      >
        缺 {{ cell.deficit }} 個魚
      </p>
    </section>
  </div>
</template>
