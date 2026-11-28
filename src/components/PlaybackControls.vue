<script setup lang="ts">
/** Step, scrub and auto-play through frame indices; each frame is one event tick. */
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

function reset() {
  stop()
  go(0)
}

onBeforeUnmount(stop)
</script>

<template>
  <div class="flex items-center gap-2">
    <button
      data-testid="reset"
      aria-label="重設"
      title="重設"
      class="flex items-center rounded border border-slate-300 px-2.5 py-1.5 text-slate-700"
      @click="reset"
    >
      <svg viewBox="0 0 16 16" class="size-4" fill="currentColor" aria-hidden="true">
        <path d="M8 3a5 5 0 1 1-4.9 6h1.6A3.5 3.5 0 1 0 8 4.5V7L4.5 3.75 8 .5z" />
      </svg>
    </button>
    <button
      data-testid="prev"
      aria-label="上一事件"
      title="上一事件"
      class="flex items-center rounded border border-slate-300 px-2.5 py-1.5 text-slate-700 disabled:opacity-40"
      :disabled="index <= 0"
      @click="go(index - 1)"
    >
      <svg viewBox="0 0 16 16" class="size-4" fill="currentColor" aria-hidden="true">
        <path d="M3 3h2v10H3zM13 3v10L6 8z" />
      </svg>
    </button>
    <button
      data-testid="play"
      :aria-label="playing ? '暫停' : '播放'"
      :title="playing ? '暫停' : '播放'"
      class="flex w-10 items-center justify-center rounded bg-slate-800 py-1.5 text-white"
      @click="togglePlay"
    >
      <svg v-if="playing" viewBox="0 0 16 16" class="size-4" fill="currentColor" aria-hidden="true">
        <path d="M4 3h3v10H4zM9 3h3v10H9z" />
      </svg>
      <svg v-else viewBox="0 0 16 16" class="size-4" fill="currentColor" aria-hidden="true">
        <path d="M4 2.5v11L13 8z" />
      </svg>
    </button>
    <button
      data-testid="next"
      aria-label="下一事件"
      title="下一事件"
      class="flex items-center rounded border border-slate-300 px-2.5 py-1.5 text-slate-700 disabled:opacity-40"
      :disabled="index >= count - 1"
      @click="go(index + 1)"
    >
      <svg viewBox="0 0 16 16" class="size-4" fill="currentColor" aria-hidden="true">
        <path d="M11 3h2v10h-2zM3 3v10l7-5z" />
      </svg>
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
