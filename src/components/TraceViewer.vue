<script setup lang="ts">
/** A tick-by-tick replay of one trace: map, fish, controls and event log. */
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import type { ActionChange, ActionRef, NewAction } from '../scenario/edit'
import type { Frame, Trace } from '../trace/types'
import { isTyping } from '../trace/keys'
import { formatTime } from '../trace/time'
import EnemyTable from './EnemyTable.vue'
import EventLog from './EventLog.vue'
import GridMap from './GridMap.vue'
import PlaybackControls from './PlaybackControls.vue'

const props = withDefaults(
  defineProps<{
    trace: Trace
    /** Whether space, R and the arrow, D and A keys drive the replay. */
    keyboard?: boolean
    /** Whether Y holds its fixed 兵; the replay shows a switch for it. */
    ySealed?: boolean
  }>(),
  { keyboard: true, ySealed: true },
)

const emit = defineEmits<{
  'update-action': [ref: ActionRef, change: ActionChange]
  'delete-action': [ref: ActionRef]
  'add-action': [action: NewAction]
  'update:ySealed': [sealed: boolean]
}>()

const frames = computed(() => props.trace.frames)
const minTick = computed(() => frames.value[0]?.tick ?? 0)
const maxTick = computed(() => frames.value[frames.value.length - 1]?.tick ?? 0)

const tick = ref(minTick.value)

const controls = ref<InstanceType<typeof PlaybackControls>>()

/** Space plays or pauses, R resets; the right arrow or D steps forward, the left arrow or A back. */
function onKey(e: KeyboardEvent) {
  if (!props.keyboard || e.ctrlKey || e.metaKey || e.altKey || isTyping(e.target)) return
  const k = e.key.toLowerCase()
  if (k === ' ') {
    e.preventDefault()
    // A focused button would also take the space as a click.
    if (e.target instanceof HTMLButtonElement) e.target.blur()
    controls.value?.togglePlay()
  } else if (k === 'r') {
    e.preventDefault()
    controls.value?.reset()
  } else if (k === 'arrowright' || k === 'd') {
    e.preventDefault()
    tick.value = Math.min(tick.value + 1, maxTick.value)
  } else if (k === 'arrowleft' || k === 'a') {
    e.preventDefault()
    tick.value = Math.max(tick.value - 1, minTick.value)
  }
}

onMounted(() => window.addEventListener('keydown', onKey))
onBeforeUnmount(() => window.removeEventListener('keydown', onKey))

/** A new trace after an edit keeps the current tick, pulled back inside its range. */
watch([minTick, maxTick], ([lo, hi]) => {
  tick.value = Math.min(Math.max(tick.value, lo), hi)
})

/** Index of the last frame at or before the current tick. */
const index = computed(() => {
  let i = 0
  while (i + 1 < frames.value.length && frames.value[i + 1]!.tick <= tick.value) i++
  return i
})

/** The state at the current tick: the last frame, with every fish's progress counted forward. */
const frame = computed<Frame>(() => {
  const f = frames.value[index.value]!
  const elapsed = tick.value - f.tick
  return {
    ...f,
    tick: tick.value,
    enemies: f.enemies.map((e) =>
      e.progress
        ? {
            ...e,
            progress: {
              ...e.progress,
              done: Math.min(e.progress.total, e.progress.done + elapsed),
            },
          }
        : e,
    ),
  }
})
</script>

<template>
  <div class="flex flex-col gap-4">
    <PlaybackControls ref="controls" v-model:tick="tick" :min-tick="minTick" :max-tick="maxTick" />

    <div class="grid gap-6 md:grid-cols-[auto_1fr]">
      <div data-testid="left-column" class="flex flex-col gap-3">
        <p data-testid="tick-line" data-tour="time" class="self-start text-sm text-slate-500">
          時間
          <span class="font-mono text-lg text-slate-800"
            ><span data-testid="tick">{{ formatTime(tick) }}</span> /
            {{ formatTime(maxTick) }}</span
          >
        </p>
        <div data-tour="y-seal" class="flex flex-col gap-1 text-sm">
          <label class="flex cursor-pointer items-center gap-2 self-start text-slate-600">
            <input
              data-testid="y-sealed"
              type="checkbox"
              class="cursor-pointer"
              :checked="ySealed"
              @change="emit('update:ySealed', ($event.target as HTMLInputElement).checked)"
            />
            Y 已封（Y 上有兵）
          </label>
          <p
            v-if="!ySealed"
            data-testid="y-unsealed-note"
            class="rounded bg-amber-50 px-2 py-1 text-xs text-amber-800"
          >
            檢視用：Y 沒封時，A 中的魚會優先游向 Y，游到就算抵達。這個開關不會存進
            JSON，自動規劃仍以 Y 封住計算。
          </p>
        </div>
        <GridMap :frame="frame" />
        <EnemyTable :enemies="frame.enemies" />
      </div>
      <div data-testid="right-column" data-tour="events" class="relative min-h-80 min-w-0">
        <div class="absolute inset-0">
          <EventLog
            :frames="frames"
            :index="index"
            :tick="tick"
            @select="tick = frames[$event]!.tick"
            @update-action="(r, c) => emit('update-action', r, c)"
            @delete-action="(r) => emit('delete-action', r)"
            @add-action="(a) => emit('add-action', a)"
          />
        </div>
      </div>
    </div>
  </div>
</template>
