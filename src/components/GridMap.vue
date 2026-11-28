<script setup lang="ts">
/** The map at one frame: cells A–D with marks, fish and missing 魚 marks; Y and the entry as notes. */
import { computed } from 'vue'
import { enemiesIn, markDeficit } from '../trace/derive'
import { KIND_LABEL, MARK_LABEL, PHASE_LABEL } from '../trace/labels'
import { CELL_INFO, goalDistance, isWater } from '../trace/map'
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

/** The cells drawn as boxes; Y and X are drawn as notes in their grid slots instead. */
const DRAWN: readonly CellId[] = ['A', 'B', 'D', 'C']

const at = (id: CellId) => `${ROW_START[CELL_INFO[id].row]} ${COL_START[CELL_INFO[id].col]}`

const cells = computed(() =>
  DRAWN.map((id) => {
    const info = CELL_INFO[id]
    const water = isWater(id) ? id : null
    const mark: MarkKind | 'none' | null = water ? (props.frame.cells[water].mark ?? 'none') : null
    return {
      id,
      kind: info.kind,
      position: at(id),
      distance: goalDistance(id),
      mark,
      enemies: enemiesIn(props.frame, id),
      deficit: water ? markDeficit(props.frame, water) : 0,
    }
  }),
)

const arrived = computed(() => props.frame.enemies.filter((e) => e.phase === 'arrived'))

function enemyDetail(e: EnemyState): string {
  if (e.phase === 'entering' && e.progress) return `${e.progress.done}/${e.progress.total}`
  if (e.phase === 'swimming' && e.target) return `→ ${e.target}`
  if (e.phase === 'waiting' && e.retryAt !== undefined) return `@${e.retryAt}`
  return ''
}
</script>

<template>
  <div
    class="grid grid-cols-[repeat(2,minmax(0,10rem))_6rem] grid-rows-[auto_repeat(2,10rem)] gap-2"
  >
    <div
      data-testid="goal"
      :class="[
        at('Y'),
        'flex flex-col gap-1 rounded-lg border-2 border-dashed border-indigo-400 px-2 py-1 text-xs text-slate-600',
      ]"
    >
      <p>↑ Y：固定放兵，走上去即失敗</p>
      <p v-if="arrived.length" class="flex flex-wrap items-center gap-1 text-red-700">
        已抵達：
        <span
          v-for="e in arrived"
          :key="e.id"
          data-testid="arrived"
          class="rounded-full bg-red-600 px-2 py-0.5 text-white"
          >{{ e.id }}</span
        >
      </p>
    </div>

    <div
      data-testid="entry"
      :class="[at('X'), 'flex items-center text-xs leading-snug text-slate-500']"
    >
      ← 進場<br />（踩上 C 邊緣）
    </div>

    <section
      v-for="cell in cells"
      :key="cell.id"
      :data-cell="cell.id"
      :data-kind="cell.kind"
      :class="[
        cell.position,
        'flex flex-col gap-1.5 rounded-lg border-2 p-2',
        cell.kind === 'water' ? 'bg-sky-50' : 'bg-[#d9b56f]',
        cell.deficit > 0 ? 'border-red-500' : 'border-slate-300',
      ]"
    >
      <header class="flex items-baseline justify-between">
        <span class="text-2xl font-bold text-slate-700">{{ cell.id }}</span>
        <span class="text-xs text-slate-500">
          {{ KIND_LABEL[cell.kind] }}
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
