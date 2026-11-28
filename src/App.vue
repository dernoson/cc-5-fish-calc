<script setup lang="ts">
import { ref } from 'vue'

const count = ref(0)
</script>

<template>
  <main class="mx-auto max-w-3xl px-4 py-8">
    <h1 class="text-3xl font-bold">Algorithm Demo</h1>
    <p class="mt-2 text-gray-600">Vue + Vite 單檔 HTML 建置環境已就緒。</p>
    <button
      class="mt-4 rounded bg-blue-600 px-4 py-2 text-white hover:bg-blue-700"
      @click="count++"
    >
      count: {{ count }}
    </button>
  </main>
</template>
