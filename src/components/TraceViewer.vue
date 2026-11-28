<script setup lang="ts">
/** A full replay of one trace: map, fish, controls and event log. */
import { computed, ref } from 'vue'
import type { Trace } from '../trace/types'
import EnemyTable from './EnemyTable.vue'
import EventLog from './EventLog.vue'
import GridMap from './GridMap.vue'
import PlaybackControls from './PlaybackControls.vue'

const props = defineProps<{ trace: Trace }>()

const index = ref(0)
const frame = computed(() => props.trace.frames[index.value] ?? props.trace.frames[0]!)
</script>

<template>
  <div class="flex flex-col gap-4">
    <PlaybackControls v-model:index="index" :count="trace.frames.length" />

    <div class="grid gap-6 md:grid-cols-[auto_1fr]">
      <div data-testid="left-column" class="flex flex-col gap-3">
        <p class="text-sm text-slate-500">
          tick
          <span data-testid="tick" class="font-mono text-lg text-slate-800">{{ frame.tick }}</span>
        </p>
        <GridMap :frame="frame" />
        <EnemyTable :enemies="frame.enemies" />
      </div>
      <div data-testid="right-column" class="relative min-h-80 min-w-0">
        <div class="absolute inset-0 overflow-y-auto rounded border border-slate-200 p-2">
          <EventLog :frames="trace.frames" :index="index" />
        </div>
      </div>
    </div>
  </div>
</template>
