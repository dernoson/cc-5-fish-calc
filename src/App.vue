<script setup lang="ts">
import { ref } from 'vue'

const count = ref(0)
</script>

<template>
  <main class="container">
    <h1>Algorithm Demo</h1>
    <p>Vue + Vite 單檔 HTML 建置環境已就緒。</p>
    <button @click="count++">count: {{ count }}</button>
  </main>
</template>

<style scoped>
.container {
  max-width: 720px;
  margin: 0 auto;
  padding: 2rem 1rem;
}

button {
  padding: 0.5rem 1rem;
  font-size: 1rem;
  cursor: pointer;
}
</style>
