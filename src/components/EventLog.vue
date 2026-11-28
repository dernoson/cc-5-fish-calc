<script setup lang="ts">
/** The listed events of the trace in tick order, with runs of swim failures folded; follows the current frame. */
import { computed, nextTick, reactive, ref, watch } from 'vue'
import { formatEvent, groupRows, type LogRow } from '../trace/events'
import type { Frame } from '../trace/types'

const props = defineProps<{
  frames: Frame[]
  /** Current frame index; the latest listed events at or before it are current. */
  index: number
}>()

const emit = defineEmits<{
  /** A frame index, sent when one of that frame's events is clicked. */
  select: [index: number]
}>()

const list = ref<HTMLOListElement>()
const open = reactive(new Set<string>())

const rows = computed<LogRow[]>(() =>
  props.frames.flatMap((f, i) =>
    f.events.flatMap((event, j) => {
      const text = formatEvent(event)
      return text === null ? [] : [{ key: `${i}-${j}`, frame: i, tick: f.tick, event, text }]
    }),
  ),
)

/** The frame whose events are current: the latest listed one at or before `index`. */
const currentFrame = computed(() => {
  let current = -1
  for (const r of rows.value) if (r.frame <= props.index) current = r.frame
  return current
})

const items = computed(() => groupRows(rows.value))

const isCurrent = (r: LogRow) => r.frame === currentFrame.value
const isFuture = (r: LogRow) => r.frame > props.index

function toggle(key: string) {
  if (open.has(key)) open.delete(key)
  else open.add(key)
}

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

const rowClass = (r: LogRow) => [
  'flex cursor-pointer gap-2 rounded px-2 py-1 hover:bg-slate-100',
  isCurrent(r) ? 'bg-amber-50' : '',
  isFuture(r) ? 'opacity-40' : '',
]
</script>

<template>
  <ol
    ref="list"
    class="relative flex h-full flex-col gap-1 overflow-y-auto rounded border border-slate-200 p-2 text-sm"
  >
    <template v-for="item in items" :key="item.type === 'row' ? item.row.key : item.key">
      <li
        v-if="item.type === 'row'"
        data-testid="event"
        :data-current="isCurrent(item.row)"
        :data-future="isFuture(item.row)"
        :class="rowClass(item.row)"
        @click="emit('select', item.row.frame)"
      >
        <span class="w-14 shrink-0 font-mono text-xs leading-5 text-slate-400"
          >t={{ item.row.tick }}</span
        >
        <span>{{ item.row.text }}</span>
      </li>
      <li v-else class="flex flex-col gap-1">
        <button
          data-testid="group"
          :data-current="!open.has(item.key) && item.rows.some(isCurrent)"
          :class="[
            'flex gap-2 rounded px-2 py-1 text-left text-slate-600 hover:bg-slate-100',
            !open.has(item.key) && item.rows.some(isCurrent) ? 'bg-amber-50' : '',
            item.rows.every(isFuture) ? 'opacity-40' : '',
          ]"
          @click="toggle(item.key)"
        >
          <span class="w-14 shrink-0 font-mono text-xs leading-5 text-slate-400"
            >t={{ item.rows[0]!.tick }}</span
          >
          <span>{{ open.has(item.key) ? '▾' : '▸' }} {{ item.rows.length }} 次嘗試游動失敗</span>
        </button>
        <ol
          v-if="open.has(item.key)"
          class="ml-4 flex flex-col gap-1 border-l border-slate-200 pl-2"
        >
          <li
            v-for="r in item.rows"
            :key="r.key"
            data-testid="event"
            :data-current="isCurrent(r)"
            :data-future="isFuture(r)"
            :class="rowClass(r)"
            @click="emit('select', r.frame)"
          >
            <span class="w-14 shrink-0 font-mono text-xs leading-5 text-slate-400"
              >t={{ r.tick }}</span
            >
            <span>{{ r.text }}</span>
          </li>
        </ol>
      </li>
    </template>
  </ol>
</template>
