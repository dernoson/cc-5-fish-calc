<script setup lang="ts">
/** The 2×2 map at one frame: marks, enemies per cell, missing 魚 marks, and the blocked exit. */
import { computed } from 'vue'
import { enemiesIn, markDeficit } from '../trace/derive'
import { MARK_LABEL, PHASE_LABEL } from '../trace/labels'
import type { CellId, EnemyState, Frame, MarkKind } from '../trace/types'

const props = defineProps<{ frame: Frame }>()

const MARK_CLASS: Record<MarkKind | 'none', string> = {
  fish: 'bg-rose-100 text-rose-800 ring-rose-300',
  soldier: 'bg-sky-100 text-sky-800 ring-sky-300',
  occupy: 'bg-amber-100 text-amber-800 ring-amber-300',
  none: 'bg-slate-100 text-slate-500 ring-slate-200',
}

const cells = computed(() =>
  (['A', 'B', 'C'] as const).map((id: CellId) => {
    const state = props.frame.cells[id]
    const mark: MarkKind | 'none' = state.mark ?? 'none'
    return {
      id,
      mark,
      enemies: enemiesIn(props.frame, id),
      deficit: markDeficit(props.frame, id),
    }
  }),
)

const POSITION: Record<CellId, string> = {
  A: 'col-start-1 row-start-2',
  B: 'col-start-2 row-start-2',
  C: 'col-start-2 row-start-3',
}

function enemyDetail(e: EnemyState): string {
  if (e.phase === 'stealthing' && e.progress) return `${e.progress.done}/${e.progress.total}`
  if (e.phase === 'shuttling' && e.target) return `→ ${e.target}`
  if (e.phase === 'waiting' && e.retryAt !== undefined) return `@${e.retryAt}`
  return ''
}
</script>

<template>
  <div
    class="grid grid-cols-[repeat(2,minmax(0,11rem))_4rem] grid-rows-[3rem_repeat(2,11rem)] gap-2"
  >
    <div
      data-testid="exit-cell"
      class="col-start-1 row-start-1 flex items-center justify-between rounded-lg border-2 border-dashed border-slate-300 px-2 text-sm text-slate-500"
    >
      <span>出口格（堵死）</span>
      <span :class="[MARK_CLASS.soldier, 'rounded px-2 py-0.5 text-xs ring-1']">兵</span>
    </div>

    <div
      class="col-start-1 row-start-3 rounded-lg bg-[repeating-linear-gradient(45deg,var(--color-slate-300)_0_6px,var(--color-slate-200)_6px_12px)]"
      aria-label="X（牆）"
    ></div>

    <div class="col-start-3 row-start-3 flex items-center text-sm text-slate-500">← 入口</div>

    <section
      v-for="cell in cells"
      :key="cell.id"
      :data-cell="cell.id"
      :class="[
        POSITION[cell.id],
        'flex flex-col gap-2 rounded-lg border-2 bg-white p-2',
        cell.deficit > 0 ? 'border-red-500' : 'border-slate-300',
      ]"
    >
      <header class="text-2xl font-bold text-slate-700">{{ cell.id }}</header>

      <span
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
