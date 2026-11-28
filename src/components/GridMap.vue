<script setup lang="ts">
/** The map at one frame: cells A–D with their mark and fish; Y and the entry as notes. */
import { computed } from 'vue'
import { enemiesIn } from '../trace/derive'
import { MARK_LABEL, PHASE_LABEL } from '../trace/labels'
import { CELL_INFO, isWater } from '../trace/map'
import type { CellId, EnemyState, Frame, MarkKind } from '../trace/types'

const props = defineProps<{ frame: Frame }>()

const MARK_CLASS: Record<MarkKind, string> = {
  fish: 'bg-rose-100 text-rose-800 ring-rose-300',
  soldier: 'bg-indigo-100 text-indigo-800 ring-indigo-300',
  occupy: 'bg-amber-100 text-amber-800 ring-amber-300',
}

const ROW_START = ['row-start-1', 'row-start-2', 'row-start-3']
const COL_START = ['', 'col-start-1', 'col-start-2', 'col-start-3']

/** The cells drawn as boxes; Y and X are drawn as notes in their grid slots instead. */
const DRAWN: readonly CellId[] = ['A', 'B', 'D', 'C']

const at = (id: CellId) => `${ROW_START[CELL_INFO[id].row]} ${COL_START[CELL_INFO[id].col]}`

const cells = computed(() =>
  DRAWN.map((id) => {
    const info = CELL_INFO[id]
    const mark: MarkKind | null = isWater(id) ? props.frame.cells[id].mark : null
    return {
      id,
      kind: info.kind,
      position: at(id),
      mark,
      enemies: enemiesIn(props.frame, id),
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
        'flex flex-col gap-1.5 rounded-lg border-2 border-slate-300 p-2',
        cell.kind === 'water' ? 'bg-sky-50' : 'bg-[#d9b56f]',
      ]"
    >
      <header class="flex items-center gap-2">
        <span class="text-2xl font-bold text-slate-700">{{ cell.id }}</span>
        <span
          v-if="cell.mark"
          data-testid="mark"
          :class="[MARK_CLASS[cell.mark], 'rounded px-1.5 py-0.5 text-base leading-none ring-1']"
          >{{ MARK_LABEL[cell.mark] }}</span
        >
      </header>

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
    </section>
  </div>
</template>
