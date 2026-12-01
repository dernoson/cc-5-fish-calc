<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import ConstraintPanel from './components/ConstraintPanel.vue'
import PlannerControl from './components/PlannerControl.vue'
import TourGuide from './components/TourGuide.vue'
import { TOUR_STEPS } from './tour/steps'
import ScenarioIO from './components/ScenarioIO.vue'
import TraceViewer from './components/TraceViewer.vue'
import { sampleScenario } from './data/sample-scenario'
import type { Scenario } from './scenario/scenario'
import { addAction, deleteAction, updateAction } from './scenario/edit'
import { History } from './scenario/history'
import { isTyping } from './trace/keys'
import { simulate } from './sim/simulate'

const scenario = ref<Scenario>(sampleScenario)
/** Bumped on every import so the replay starts again from the first frame. */
const runId = ref(0)
const touring = ref(false)
/** Whether Y holds its fixed 兵; a page-only switch for viewing, never saved or planned with. */
const ySealed = ref(true)
const trace = computed(() => simulate(scenario.value, undefined, { ySealed: ySealed.value }))

/** Undo history of the edits made in the event list and the limit panel. */
const history = new History<Scenario>(sampleScenario)

/** An edit that can be undone. */
function edit(next: Scenario) {
  history.commit(next)
  scenario.value = next
}

/** A change outside the undo list (planning, clearing a plan, importing): undo stops here. */
function replace(next: Scenario) {
  history.reset(next)
  scenario.value = next
}

function load(next: Scenario) {
  replace(next)
  runId.value++
}

/** Ctrl+Z undoes and Ctrl+Y redoes an edit; Cmd works on a Mac. */
function onKey(e: KeyboardEvent) {
  if (!(e.ctrlKey || e.metaKey) || touring.value || isTyping(e.target)) return
  const k = e.key.toLowerCase()
  if (k !== 'z' && k !== 'y') return
  e.preventDefault()
  if (k === 'z') history.undo()
  else history.redo()
  scenario.value = history.present
}

onMounted(() => window.addEventListener('keydown', onKey))
onBeforeUnmount(() => window.removeEventListener('keydown', onKey))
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
        <PlannerControl :scenario="scenario" @update:scenario="replace" />
        <ScenarioIO :scenario="scenario" @update:scenario="load" />
      </div>
    </header>
    <TraceViewer
      :key="runId"
      v-model:y-sealed="ySealed"
      :trace="trace"
      :keyboard="!touring"
      @update-action="(r, c) => edit(updateAction(scenario, r, c))"
      @delete-action="(r) => edit(deleteAction(scenario, r))"
      @add-action="(a) => edit(addAction(scenario, a))"
    />
    <ConstraintPanel :scenario="scenario" @update:scenario="edit" />
    <TourGuide v-model:open="touring" :steps="TOUR_STEPS" />
  </main>
</template>
