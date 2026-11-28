<script setup lang="ts">
/** Every event of the trace in tick order; a scrollable list that follows the current frame. */
import { computed, nextTick, ref, watch } from 'vue'
import type { Frame } from '../trace/types'

const props = defineProps<{
  frames: Frame[]
  /** Current frame index; its events are marked current, later ones future. */
  index: number
}>()

const emit = defineEmits<{
  /** A frame index, sent when one of that frame's events is clicked. */
  select: [index: number]
}>()

const list = ref<HTMLOListElement>()

const rows = computed(() =>
  props.frames.flatMap((f, i) =>
    f.events.map((e, j) => ({
      key: `${i}-${j}`,
      frame: i,
      tick: f.tick,
      current: i === props.index,
      future: i > props.index,
      ...e,
    })),
  ),
)

watch(
  () => props.index,
  async () => {
    await nextTick()
    const el = list.value
    const target = el?.querySelector<HTMLElement>('[data-current="true"]')
    if (!el || !target) return
    el.scrollTo({
      top: target.offsetTop - (el.clientHeight - target.offsetHeight) / 2,
      behavior: 'smooth',
    })
  },
)

function actorClass(actor: string): string {
  if (actor === 'player') return 'text-sky-700'
  if (actor === 'note') return 'text-slate-500'
  return 'text-rose-700'
}
</script>

<template>
  <ol
    ref="list"
    class="relative flex h-full flex-col gap-1 overflow-y-auto rounded border border-slate-200 p-2 text-sm"
  >
    <li
      v-for="r in rows"
      :key="r.key"
      data-testid="event"
      :data-current="r.current"
      :data-future="r.future"
      :class="[
        'flex cursor-pointer gap-2 rounded px-2 py-1 hover:bg-slate-100',
        r.current ? 'bg-amber-50' : '',
        r.future ? 'opacity-40' : '',
        r.highlight ? 'font-semibold ring-1 ring-red-400' : '',
      ]"
      @click="emit('select', r.frame)"
    >
      <span class="w-14 shrink-0 font-mono text-xs leading-5 text-slate-400">t={{ r.tick }}</span>
      <span :class="['w-12 shrink-0 font-mono text-xs leading-5', actorClass(r.actor)]">{{
        r.actor === 'player' ? '玩家' : r.actor === 'note' ? '說明' : r.actor
      }}</span>
      <span>{{ r.text }}</span>
    </li>
  </ol>
</template>
