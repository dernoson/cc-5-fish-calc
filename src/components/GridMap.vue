<script setup lang="ts">
/** The map at one frame: cells A–D with their mark and fish, and the path of every walking fish. */
import { computed } from 'vue'
import { enemiesIn } from '../trace/derive'
import { MARK_LABEL, PHASE_LABEL } from '../trace/labels'
import { CELL_INFO, isWater } from '../trace/map'
import { pathLength, pointAt } from '../trace/polyline'
import type { CellId, EnemyState, Frame, MarkKind } from '../trace/types'

const props = defineProps<{ frame: Frame }>()

const MARK_CLASS: Record<MarkKind, string> = {
  fish: 'bg-rose-100 text-rose-800 ring-rose-300',
  soldier: 'bg-indigo-100 text-indigo-800 ring-indigo-300',
  occupy: 'bg-amber-100 text-amber-800 ring-amber-300',
}

/** Grid rows by map row; map row 0 (Y) is not drawn. */
const ROW_START = ['', 'row-start-1', 'row-start-2']
const COL_START = ['', 'col-start-1', 'col-start-2']

/** The cells drawn; X and Y are known to the reader and left out. */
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
      enemies: nearestAttemptFirst(enemiesIn(props.frame, id)),
    }
  }),
)

/** Fish in the water first, nearest to their next attempt on top; the others after, in order. */
function nearestAttemptFirst(enemies: EnemyState[]): EnemyState[] {
  const inWater = enemies.filter((e) => e.phase === 'inWater')
  const rest = enemies.filter((e) => e.phase !== 'inWater')
  return [...inWater.sort((a, b) => (b.progress?.done ?? 0) - (a.progress?.done ?? 0)), ...rest]
}

const round = (n: number) => Number(n.toFixed(4))

/** Every walking fish's path, and where on it the fish is at the frame's tick. */
const walks = computed(() =>
  props.frame.enemies.flatMap((e) => {
    if (e.phase !== 'walking' || !e.walk) return []
    const { points, start, end } = e.walk
    const f = Math.min(1, Math.max(0, (props.frame.tick - start) / (end - start)))
    const [x, y] = pointAt(points, f * pathLength(points))
    return [
      {
        id: e.id,
        points: points.map(([px, py]) => `${px},${py}`).join(' '),
        at: [round(x), round(y)],
      },
    ]
  }),
)

function enemyDetail(e: EnemyState): string {
  if (e.progress) return `${e.progress.done}/${e.progress.total}`
  if (e.phase === 'swimming' && e.target) return `→ ${e.target}`
  return ''
}
</script>

<template>
  <div
    data-tour="map"
    class="relative grid w-full max-w-80 grid-cols-[repeat(2,minmax(0,10rem))] grid-rows-[repeat(2,10rem)] overflow-hidden rounded-lg border border-slate-300"
  >
    <section
      v-for="cell in cells"
      :key="cell.id"
      :data-cell="cell.id"
      :data-kind="cell.kind"
      :class="[
        cell.position,
        'flex flex-col gap-1.5 border border-slate-300 p-2',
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

    <svg
      viewBox="0 0 2 2"
      class="pointer-events-none absolute inset-0 h-full w-full overflow-visible"
      aria-hidden="true"
    >
      <g v-for="w in walks" :key="w.id">
        <polyline
          data-testid="walk-path"
          :points="w.points"
          fill="none"
          stroke="#334155"
          stroke-width="0.015"
          stroke-dasharray="0.05 0.04"
        />
        <circle
          data-testid="walk-dot"
          :cx="w.at[0]"
          :cy="w.at[1]"
          r="0.07"
          fill="#e11d48"
          stroke="white"
          stroke-width="0.015"
        />
        <text
          :x="w.at[0]! + 0.09"
          :y="w.at[1]! + 0.04"
          font-size="0.11"
          font-weight="600"
          fill="#9f1239"
        >
          {{ w.id }}
        </text>
      </g>
    </svg>
  </div>
</template>
