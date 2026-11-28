<script setup lang="ts">
import TraceViewer from './components/TraceViewer.vue'
import { sampleTrace } from './data/sample-trace'
</script>

<template>
  <main class="mx-auto flex max-w-5xl flex-col gap-6 px-4 py-8 text-slate-800">
    <h1 class="text-2xl font-bold">魚行 race condition 模擬</h1>
    <TraceViewer :trace="sampleTrace" />
  </main>
</template>
