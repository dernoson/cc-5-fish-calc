<script setup lang="ts">
import { computed, ref } from 'vue'
import ConstraintPanel from './components/ConstraintPanel.vue'
import PlannerControl from './components/PlannerControl.vue'
import TourGuide from './components/TourGuide.vue'
import { TOUR_STEPS } from './tour/steps'
import ScenarioIO from './components/ScenarioIO.vue'
import TraceViewer from './components/TraceViewer.vue'
import { sampleScenario } from './data/sample-scenario'
import type { Scenario } from './scenario/scenario'
import { addAction, deleteAction, updateAction } from './scenario/edit'
import { simulate } from './sim/simulate'

const scenario = ref<Scenario>(sampleScenario)
/** Bumped on every import so the replay starts again from the first frame. */
const runId = ref(0)
const touring = ref(false)
const trace = computed(() => simulate(scenario.value))

function load(next: Scenario) {
  scenario.value = next
  runId.value++
}
</script>

<template>
  <main class="mx-auto flex max-w-5xl flex-col gap-6 px-4 py-8 text-slate-800">
    <header class="flex items-start justify-between gap-4">
      <div class="flex items-center gap-3">
        <h1 class="text-2xl font-bold">魚行 race condition 模擬</h1>
        <button
          data-testid="tour-start"
          class="rounded-full border border-amber-400 bg-amber-50 px-3 py-0.5 text-sm text-amber-800 hover:bg-amber-100"
          @click="touring = true"
        >
          使用教學
        </button>
      </div>
      <div class="flex items-start gap-3">
        <PlannerControl :scenario="scenario" @update:scenario="(s) => (scenario = s)" />
        <ScenarioIO :scenario="scenario" @update:scenario="load" />
      </div>
    </header>
    <TraceViewer
      :key="runId"
      :trace="trace"
      @update-action="(r, c) => (scenario = updateAction(scenario, r, c))"
      @delete-action="(r) => (scenario = deleteAction(scenario, r))"
      @add-action="(a) => (scenario = addAction(scenario, a))"
    />
    <ConstraintPanel :scenario="scenario" @update:scenario="(s) => (scenario = s)" />
    <TourGuide v-model:open="touring" :steps="TOUR_STEPS" />
  </main>
</template>
