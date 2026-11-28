<script setup lang="ts">
/** Every fish's phase and position at one frame. */
import { PHASE_LABEL } from '../trace/labels'
import type { EnemyState } from '../trace/types'

defineProps<{ enemies: EnemyState[] }>()

function detail(e: EnemyState): string {
  if (e.phase === 'entering' && e.progress) return `${e.progress.done} / ${e.progress.total} tick`
  if (e.phase === 'swimming' && e.target) return `游向 ${e.target}`
  return ''
}
</script>

<template>
  <table class="w-full text-left text-sm">
    <thead class="text-xs text-slate-500">
      <tr>
        <th class="py-1 pr-3 font-medium">魚</th>
        <th class="py-1 pr-3 font-medium">狀態</th>
        <th class="py-1 pr-3 font-medium">位置</th>
        <th class="py-1 font-medium">備註</th>
      </tr>
    </thead>
    <tbody>
      <tr v-for="e in enemies" :key="e.id" :data-enemy="e.id" class="border-t border-slate-100">
        <td class="py-1 pr-3 font-mono">{{ e.id }}</td>
        <td data-testid="phase" class="py-1 pr-3">
          {{ PHASE_LABEL[e.phase] }}
          <span v-if="e.phase === 'waiting' && e.retryAt !== undefined" class="text-slate-500"
            >（t={{ e.retryAt }}）</span
          >
        </td>
        <td class="py-1 pr-3">{{ e.cell ?? '—' }}</td>
        <td class="py-1 text-slate-500">{{ detail(e) }}</td>
      </tr>
    </tbody>
  </table>
</template>
