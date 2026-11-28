<script setup lang="ts">
import { computed, ref } from 'vue'
import ScenarioIO from './components/ScenarioIO.vue'
import TraceViewer from './components/TraceViewer.vue'
import { sampleScenario } from './data/sample-scenario'
import type { Scenario } from './scenario/scenario'
import { addAction, deleteAction, updateAction } from './scenario/edit'
import { simulate } from './sim/simulate'

const scenario = ref<Scenario>(sampleScenario)
/** Bumped on every import so the replay starts again from the first frame. */
const runId = ref(0)
const trace = computed(() => simulate(scenario.value))

function load(next: Scenario) {
  scenario.value = next
  runId.value++
}
</script>

<template>
  <main class="mx-auto flex max-w-5xl flex-col gap-6 px-4 py-8 text-slate-800">
    <header class="flex items-start justify-between gap-4">
      <h1 class="text-2xl font-bold">魚行 race condition 模擬</h1>
      <ScenarioIO :scenario="scenario" @update:scenario="load" />
    </header>
    <TraceViewer
      :key="runId"
      :trace="trace"
      @update-action="(r, c) => (scenario = updateAction(scenario, r, c))"
      @delete-action="(r) => (scenario = deleteAction(scenario, r))"
      @add-action="(a) => (scenario = addAction(scenario, a))"
    />
  </main>
</template>
