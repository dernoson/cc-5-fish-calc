/// <reference types="vitest/config" />
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import tailwindcss from '@tailwindcss/vite'
import { viteSingleFile } from 'vite-plugin-singlefile'

// viteSingleFile 會把所有 JS / CSS 內嵌進 dist/index.html，
// 產出單一可直接以 file:// 開啟的 HTML 檔。
export default defineConfig({
  plugins: [vue(), tailwindcss(), viteSingleFile()],
  test: {
    environment: 'happy-dom',
    include: ['tests/**/*.test.ts'],
  },
})
