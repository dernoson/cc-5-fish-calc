<script setup lang="ts">
/** The planner's forbidden intervals: listed, deleted and added here; editing them never re-plans. */
import { computed, ref } from 'vue'
import { addForbid, deleteForbid, type ForbidKind } from '../scenario/edit'
import type { Scenario } from '../scenario/scenario'
import { formatTime, parseTime } from '../trace/time'

const props = defineProps<{ scenario: Scenario }>()

const emit = defineEmits<{ 'update:scenario': [scenario: Scenario] }>()

const KIND_LABEL: Record<ForbidKind, string> = { place: '禁止下兵', remove: '禁止抽兵' }

const limits = computed(() => [
  ...props.scenario.forbidPlace.map((v, index) => ({ kind: 'place' as const, index, ...v })),
  ...props.scenario.forbidRemove.map((v, index) => ({ kind: 'remove' as const, index, ...v })),
])

const kind = ref<ForbidKind>('place')
const from = ref('')
const to = ref('')

const range = computed(() => {
  const a = parseTime(from.value)
  const b = parseTime(to.value)
  return a === null || b === null || b < a ? null : { from: a, to: b }
})

function add() {
  if (!range.value) return
  emit('update:scenario', addForbid(props.scenario, kind.value, range.value))
  from.value = ''
  to.value = ''
}

const inputClass = 'w-20 rounded border border-slate-300 px-1.5 py-0.5 font-mono text-xs'
</script>

<template>
  <section
    data-tour="limits"
    class="flex flex-col gap-2 rounded border border-slate-200 p-3 text-sm"
  >
    <header class="flex items-baseline gap-2">
      <h2 class="font-medium">限制</h2>
      <span class="text-xs text-slate-500"
        >自動規劃不會在這些時間下兵或抽兵；修改後不會自動重新規劃</span
      >
    </header>

    <p v-if="limits.length === 0" class="text-xs text-slate-500">沒有限制</p>
    <ul v-else class="flex flex-col gap-1">
      <li
        v-for="l in limits"
        :key="`${l.kind}${l.index}`"
        data-testid="limit"
        class="flex items-center gap-2"
      >
        <span
          :class="[
            'rounded px-1.5 py-0.5 text-xs',
            l.kind === 'place' ? 'bg-indigo-100 text-indigo-800' : 'bg-amber-100 text-amber-800',
          ]"
          >{{ KIND_LABEL[l.kind] }}</span
        >
        <span class="font-mono text-xs">{{ formatTime(l.from) }} – {{ formatTime(l.to) }}</span>
        <button
          data-testid="limit-delete"
          class="rounded px-1.5 py-0.5 text-xs text-slate-500 hover:bg-slate-200 hover:text-red-700"
          @click="emit('update:scenario', deleteForbid(scenario, l.kind, l.index))"
        >
          刪除
        </button>
      </li>
    </ul>

    <div class="flex items-center gap-1.5 text-xs">
      <select
        v-model="kind"
        data-testid="limit-kind"
        class="rounded border border-slate-300 px-1.5 py-0.5"
      >
        <option value="place">禁止下兵</option>
        <option value="remove">禁止抽兵</option>
      </select>
      <input v-model="from" data-testid="limit-from" placeholder="起 秒:tick" :class="inputClass" />
      <span>–</span>
      <input v-model="to" data-testid="limit-to" placeholder="迄 秒:tick" :class="inputClass" />
      <button
        data-testid="limit-add"
        class="rounded bg-slate-800 px-2 py-0.5 text-white disabled:opacity-40"
        :disabled="!range"
        @click="add"
      >
        新增
      </button>
    </div>
  </section>
</template>
