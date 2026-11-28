<script setup lang="ts">
/** Events of every frame up to the current one, newest last. */
import { computed } from 'vue'
import type { Frame } from '../trace/types'

const props = defineProps<{
  frames: Frame[]
  /** Current frame index; later frames are not shown. */
  index: number
}>()

const rows = computed(() =>
  props.frames.slice(0, props.index + 1).flatMap((f, i) =>
    f.events.map((e, j) => ({
      key: `${i}-${j}`,
      tick: f.tick,
      current: i === props.index,
      ...e,
    })),
  ),
)

function actorClass(actor: string): string {
  if (actor === 'player') return 'text-sky-700'
  if (actor === 'note') return 'text-slate-500'
  return 'text-rose-700'
}
</script>

<template>
  <ol class="flex flex-col gap-1 text-sm">
    <li
      v-for="r in rows"
      :key="r.key"
      data-testid="event"
      :data-current="r.current"
      :class="[
        'flex gap-2 rounded px-2 py-1',
        r.current ? 'bg-amber-50' : '',
        r.highlight ? 'font-semibold ring-1 ring-red-400' : '',
      ]"
    >
      <span class="w-14 shrink-0 font-mono text-xs leading-5 text-slate-400">t={{ r.tick }}</span>
      <span :class="['w-12 shrink-0 font-mono text-xs leading-5', actorClass(r.actor)]">{{
        r.actor === 'player' ? '玩家' : r.actor === 'note' ? '說明' : r.actor
      }}</span>
      <span>{{ r.text }}</span>
    </li>
  </ol>
</template>
