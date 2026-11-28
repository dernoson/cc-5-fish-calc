<script setup lang="ts">
/** Every enemy's phase and position at one frame. */
import { PHASE_LABEL } from '../trace/labels'
import type { EnemyState } from '../trace/types'

defineProps<{ enemies: EnemyState[] }>()

function detail(e: EnemyState): string {
  if (e.phase === 'stealthing' && e.progress) return `${e.progress.done} / ${e.progress.total} tick`
  if (e.phase === 'shuttling' && e.target) return `前往 ${e.target}`
  if (e.phase === 'waiting' && e.retryAt !== undefined) return `tick ${e.retryAt} 重試`
  return ''
}
</script>

<template>
  <table class="w-full text-left text-sm">
    <thead class="text-xs text-slate-500">
      <tr>
        <th class="py-1 pr-3 font-medium">敵人</th>
        <th class="py-1 pr-3 font-medium">狀態</th>
        <th class="py-1 pr-3 font-medium">位置</th>
        <th class="py-1 font-medium">備註</th>
      </tr>
    </thead>
    <tbody>
      <tr v-for="e in enemies" :key="e.id" :data-enemy="e.id" class="border-t border-slate-100">
        <td class="py-1 pr-3 font-mono">{{ e.id }}</td>
        <td class="py-1 pr-3">{{ PHASE_LABEL[e.phase] }}</td>
        <td class="py-1 pr-3">{{ e.cell ?? '—' }}</td>
        <td class="py-1 text-slate-500">{{ detail(e) }}</td>
      </tr>
    </tbody>
  </table>
</template>
