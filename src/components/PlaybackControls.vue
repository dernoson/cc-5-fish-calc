<script setup lang="ts">
/** Step, scrub and auto-play through frame indices. */
import { onBeforeUnmount, ref, watch } from 'vue'

const props = withDefaults(
  defineProps<{
    /** Current frame index, 0-based. */
    index: number
    /** Number of frames. */
    count: number
    /** Milliseconds between frames while playing. */
    intervalMs?: number
  }>(),
  { intervalMs: 800 },
)

const emit = defineEmits<{ 'update:index': [index: number] }>()

const playing = ref(false)
let timer: ReturnType<typeof setInterval> | undefined
let cursor = props.index

watch(
  () => props.index,
  (i) => {
    cursor = i
  },
)

function go(i: number) {
  if (i < 0 || i >= props.count) return
  cursor = i
  emit('update:index', i)
}

function stop() {
  playing.value = false
  clearInterval(timer)
  timer = undefined
}

function togglePlay() {
  if (playing.value) return stop()
  playing.value = true
  timer = setInterval(() => {
    if (cursor >= props.count - 1) return stop()
    go(cursor + 1)
  }, props.intervalMs)
}

onBeforeUnmount(stop)
</script>

<template>
  <div class="flex items-center gap-2">
    <button
      data-testid="prev"
      class="rounded border border-slate-300 px-3 py-1 text-sm disabled:opacity-40"
      :disabled="index <= 0"
      @click="go(index - 1)"
    >
      上一幀
    </button>
    <button
      data-testid="play"
      class="w-16 rounded bg-slate-800 px-3 py-1 text-sm text-white"
      @click="togglePlay"
    >
      {{ playing ? '暫停' : '播放' }}
    </button>
    <button
      data-testid="next"
      class="rounded border border-slate-300 px-3 py-1 text-sm disabled:opacity-40"
      :disabled="index >= count - 1"
      @click="go(index + 1)"
    >
      下一幀
    </button>
    <input
      type="range"
      class="flex-1"
      :min="0"
      :max="count - 1"
      :value="index"
      @input="go(Number(($event.target as HTMLInputElement).value))"
    />
    <span class="w-16 text-right text-xs text-slate-500">{{ index + 1 }} / {{ count }}</span>
  </div>
</template>
