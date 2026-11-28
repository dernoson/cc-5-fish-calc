<script setup lang="ts">
/** A tick-by-tick replay of one trace: map, fish, controls and event log. */
import { computed, ref, watch } from 'vue'
import type { ActionChange, ActionRef, NewAction } from '../scenario/edit'
import type { Frame, Trace } from '../trace/types'
import { formatTime } from '../trace/time'
import EnemyTable from './EnemyTable.vue'
import EventLog from './EventLog.vue'
import GridMap from './GridMap.vue'
import PlaybackControls from './PlaybackControls.vue'

const props = defineProps<{ trace: Trace }>()

const emit = defineEmits<{
  'update-action': [ref: ActionRef, change: ActionChange]
  'delete-action': [ref: ActionRef]
  'add-action': [action: NewAction]
}>()

const frames = computed(() => props.trace.frames)
const minTick = computed(() => frames.value[0]?.tick ?? 0)
const maxTick = computed(() => frames.value[frames.value.length - 1]?.tick ?? 0)

const tick = ref(minTick.value)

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
    <PlaybackControls v-model:tick="tick" :min-tick="minTick" :max-tick="maxTick" />

    <div class="grid gap-6 md:grid-cols-[auto_1fr]">
      <div data-testid="left-column" class="flex flex-col gap-3">
        <p data-testid="tick-line" data-tour="time" class="self-start text-sm text-slate-500">
          時間
          <span class="font-mono text-lg text-slate-800"
            ><span data-testid="tick">{{ formatTime(tick) }}</span> /
            {{ formatTime(maxTick) }}</span
          >
        </p>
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
