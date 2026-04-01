import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import { resolve } from 'path'

export default defineConfig({
  plugins: [vue()],
  resolve: {
    alias: {
      '@': resolve(__dirname, 'src'),
    },
  },
  server: {
    port: 5173,
    proxy: {
      '/api/orders': {
        target: 'http://localhost:3001',
        changeOrigin: true,
      },
      '/api/payments': {
        target: 'http://localhost:3002',
        changeOrigin: true,
      },
      '/api/inventory': {
        target: 'http://localhost:3004',
        changeOrigin: true,
      },
    },
  },
})
