<script setup lang="ts">
/** Every fish with its position and phase at one frame. */
import { PHASE_LABEL } from '../trace/labels'
import type { EnemyState } from '../trace/types'

defineProps<{ enemies: EnemyState[] }>()

function detail(e: EnemyState): string {
  if (e.progress) return `（${e.progress.done}/${e.progress.total}）`
  if (e.phase === 'swimming' && e.target) return `（→ ${e.target}）`
  return ''
}
</script>

<template>
  <table data-tour="fish" class="w-full text-left text-sm">
    <thead class="text-xs text-slate-500">
      <tr>
        <th class="py-1 pr-3 font-medium">魚（位置）</th>
        <th class="py-1 font-medium">狀態</th>
      </tr>
    </thead>
    <tbody>
      <tr v-for="e in enemies" :key="e.id" :data-enemy="e.id" class="border-t border-slate-100">
        <td data-testid="fish" class="py-1 pr-3 font-mono">
          {{ e.id }}<template v-if="e.cell">（{{ e.cell }}）</template>
        </td>
        <td
          data-testid="phase"
          :class="['py-1', e.phase === 'arrived' ? 'font-semibold text-red-600' : '']"
        >
          {{ PHASE_LABEL[e.phase] }}<span class="text-slate-500">{{ detail(e) }}</span>
        </td>
      </tr>
    </tbody>
  </table>
</template>
