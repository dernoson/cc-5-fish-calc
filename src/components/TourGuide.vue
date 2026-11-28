<script setup lang="ts">
/** A step-by-step tour that dims the page, spotlights one part at a time and explains it. */
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue'
import type { TourStep } from '../tour/steps'

const props = defineProps<{ open: boolean; steps: TourStep[] }>()

const emit = defineEmits<{ 'update:open': [open: boolean] }>()

const index = ref(0)
const rect = ref({ top: 0, left: 0, width: 0, height: 0 })
const step = computed(() => props.steps[index.value]!)
const isLast = computed(() => index.value === props.steps.length - 1)

/** Space left around the framed part. */
const PAD = 8

function target(): HTMLElement | null {
  return document.querySelector<HTMLElement>(`[data-tour="${step.value.target}"]`)
}

function measure() {
  const el = target()
  if (!el) return
  const r = el.getBoundingClientRect()
  rect.value = {
    top: r.top - PAD,
    left: r.left - PAD,
    width: r.width + 2 * PAD,
    height: r.height + 2 * PAD,
  }
}

async function show() {
  await nextTick()
  target()?.scrollIntoView?.({ block: 'center', behavior: 'smooth' })
  measure()
  // Measure again once the smooth scroll has settled.
  setTimeout(measure, 400)
}

function close() {
  emit('update:open', false)
}

function next() {
  if (isLast.value) return close()
  index.value++
}

function prev() {
  if (index.value > 0) index.value--
}

function onKey(e: KeyboardEvent) {
  if (e.key === 'Escape') close()
  else if (e.key === 'ArrowRight') next()
  else if (e.key === 'ArrowLeft') prev()
}

function listen(on: boolean) {
  if (on) {
    window.addEventListener('keydown', onKey)
    window.addEventListener('resize', measure)
    window.addEventListener('scroll', measure, true)
  } else {
    window.removeEventListener('keydown', onKey)
    window.removeEventListener('resize', measure)
    window.removeEventListener('scroll', measure, true)
  }
}

watch(
  () => props.open,
  (open) => {
    listen(open)
    if (open) {
      index.value = 0
      show()
    }
  },
  { immediate: true },
)
watch(index, show)
onBeforeUnmount(() => listen(false))

/** The card goes below the framed part when there is room, otherwise above it. */
const cardStyle = computed(() => {
  const r = rect.value
  const below = r.top + r.height + 12
  const fitsBelow = below + 220 < window.innerHeight
  const left = Math.min(Math.max(12, r.left), window.innerWidth - 372)
  return fitsBelow
    ? { top: `${below}px`, left: `${left}px` }
    : { top: `${Math.max(12, r.top - 12)}px`, left: `${left}px`, transform: 'translateY(-100%)' }
})
</script>

<template>
  <Teleport to="body">
    <div v-if="open" class="fixed inset-0 z-50" role="dialog" aria-label="使用教學">
      <div class="absolute inset-0" @click="close"></div>
      <div
        data-testid="tour-spotlight"
        class="pointer-events-none fixed rounded-lg ring-2 ring-amber-400 transition-all duration-300 ease-out"
        :style="{
          top: `${rect.top}px`,
          left: `${rect.left}px`,
          width: `${rect.width}px`,
          height: `${rect.height}px`,
          boxShadow: '0 0 0 9999px rgb(15 23 42 / 0.55)',
        }"
      ></div>
      <div
        data-testid="tour-card"
        class="fixed w-[360px] rounded-lg bg-white p-4 text-sm text-slate-700 shadow-xl transition-all duration-300 ease-out"
        :style="cardStyle"
      >
        <div class="mb-1 flex items-baseline justify-between">
          <h3 class="font-bold text-slate-800">{{ step.title }}</h3>
          <span class="text-xs text-slate-400">{{ index + 1 }} / {{ steps.length }}</span>
        </div>
        <p v-for="(p, i) in step.body" :key="i" class="mt-1 leading-relaxed">{{ p }}</p>
        <div class="mt-3 flex items-center justify-between">
          <button class="text-xs text-slate-500 hover:text-slate-800" @click="close">結束</button>
          <div class="flex gap-2">
            <button
              data-testid="tour-prev"
              class="rounded border border-slate-300 px-2 py-0.5 text-xs disabled:opacity-40"
              :disabled="index === 0"
              @click="prev"
            >
              上一步
            </button>
            <button
              data-testid="tour-next"
              class="rounded bg-slate-800 px-2 py-0.5 text-xs text-white"
              @click="next"
            >
              {{ isLast ? '完成' : '下一步' }}
            </button>
          </div>
        </div>
      </div>
    </div>
  </Teleport>
</template>
