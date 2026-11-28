<script setup lang="ts">
/** The auto-plan buttons: add the places and removals of 兵 that keep every fish in, or drop them. */
import { computed, ref } from 'vue'
import { plan } from '../plan/planner'
import { clearPlanned } from '../scenario/edit'
import type { Scenario } from '../scenario/scenario'
import { formatTime } from '../trace/time'

const props = defineProps<{ scenario: Scenario }>()

const emit = defineEmits<{ 'update:scenario': [scenario: Scenario] }>()

const running = ref(false)
const plannedCount = computed(
  () =>
    [...props.scenario.placeSoldier, ...props.scenario.removeSoldier].filter((a) => a.planned)
      .length,
)

function clear() {
  status.value = `已刪除 ${plannedCount.value} 次規劃的操作`
  failed.value = false
  emit('update:scenario', clearPlanned(props.scenario))
}
const status = ref('')
const failed = ref(false)

async function run() {
  running.value = true
  status.value = '規劃中…'
  failed.value = false
  // Let the status paint before the planner holds the page.
  await new Promise((r) => setTimeout(r, 0))
  const r = plan(props.scenario)
  running.value = false
  if (!r.ok) {
    failed.value = true
    status.value = r.escape
      ? `無法讓所有魚都不逃：${r.escape.fish} 在 ${formatTime(r.escape.tick)} 抵達 Y`
      : '無法讓所有魚都不逃'
    return
  }
  const places = r.added.filter((a) => a.kind === 'place').length
  const removes = r.added.length - places
  status.value =
    r.added.length === 0
      ? '不需要加任何操作'
      : `已加入 ${r.added.length} 次操作（下兵 ${places}、抽兵 ${removes}）`
  if (r.added.length > 0) emit('update:scenario', r.scenario)
}
</script>

<template>
  <div data-tour="plan" class="flex flex-col items-end gap-1">
    <div class="flex gap-2">
      <button
        data-testid="plan"
        class="rounded bg-slate-800 px-3 py-1 text-sm text-white disabled:opacity-40"
        :disabled="running"
        @click="run"
      >
        自動規劃
      </button>
      <button
        data-testid="plan-clear"
        class="rounded border border-slate-300 px-3 py-1 text-sm text-slate-700 disabled:opacity-40"
        :disabled="running || plannedCount === 0"
        @click="clear"
      >
        刪除規劃結果
      </button>
    </div>
    <p
      v-if="status"
      data-testid="plan-status"
      :class="['text-xs', failed ? 'text-red-700' : 'text-slate-500']"
    >
      {{ status }}
    </p>
  </div>
</template>
