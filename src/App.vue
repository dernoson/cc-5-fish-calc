<script setup lang="ts">
import TraceViewer from './components/TraceViewer.vue'
import { sampleTrace } from './data/sample-trace'
</script>

<template>
  <main class="mx-auto flex max-w-5xl flex-col gap-6 px-4 py-8 text-slate-800">
    <header class="flex flex-col gap-2">
      <h1 class="text-2xl font-bold">魚行 race condition 模擬</h1>
      <p class="text-slate-600">{{ sampleTrace.description }}</p>
    </header>

    <aside class="rounded border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">
      <p class="font-medium">範例使用的時間假設（尚待確認）</p>
      <ul class="mt-1 list-disc pl-5">
        <li v-for="a in sampleTrace.assumptions" :key="a">{{ a }}</li>
      </ul>
    </aside>

    <TraceViewer :trace="sampleTrace" />
  </main>
</template>
