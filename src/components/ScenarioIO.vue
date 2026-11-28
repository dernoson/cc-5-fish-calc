<script setup lang="ts">
/** Import a scenario from a JSON file, or export the current one as a download. */
import { ref } from 'vue'
import { parseScenario, serializeScenario, type Scenario } from '../scenario/scenario'

const props = defineProps<{ scenario: Scenario }>()

const emit = defineEmits<{ 'update:scenario': [scenario: Scenario] }>()

const input = ref<HTMLInputElement>()
const error = ref('')

async function onChoose(e: Event) {
  const el = e.target as HTMLInputElement
  const file = el.files?.[0]
  if (!file) return
  const result = parseScenario(await file.text())
  el.value = ''
  if (!result.ok) {
    error.value = `匯入失敗：${result.error}`
    return
  }
  error.value = ''
  emit('update:scenario', result.scenario)
}

function exportFile() {
  const blob = new Blob([serializeScenario(props.scenario)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = 'scenario.json'
  a.click()
  URL.revokeObjectURL(url)
}
</script>

<template>
  <div data-tour="io" class="flex flex-col items-end gap-1">
    <div class="flex gap-2">
      <button
        data-testid="import"
        class="rounded border border-slate-300 px-3 py-1 text-sm text-slate-700"
        @click="input?.click()"
      >
        匯入
      </button>
      <button
        data-testid="export"
        class="rounded border border-slate-300 px-3 py-1 text-sm text-slate-700"
        @click="exportFile"
      >
        匯出
      </button>
      <input
        ref="input"
        type="file"
        accept=".json,application/json"
        class="hidden"
        @change="onChoose"
      />
    </div>
    <p v-if="error" data-testid="io-error" class="text-xs text-red-700">{{ error }}</p>
  </div>
</template>
