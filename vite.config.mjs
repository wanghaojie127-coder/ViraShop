import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import { studioPlugin } from './server/studio.mjs'

export default defineConfig(({ mode, command }) => ({
  build: { outDir: 'dist/client' },
  optimizeDeps: { include: ['react', 'react-dom/client'] },
  server: { host: '127.0.0.1', cors: false, warmup: { clientFiles: ['./src/main.jsx'] } },
  preview: { host: '127.0.0.1', cors: false },
  plugins: [react(), command === 'serve' && studioPlugin(loadEnv(mode, process.cwd(), 'VIRASHOP_'))],
}))
