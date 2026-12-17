import { defineConfig } from 'vite'
export default defineConfig({
  server: { host: '0.0.0.0', allowedHosts: true, watch: { ignored: ['**/node_modules/**', '**/src-tauri/target/**', '**/dist/**', '**/public/ocr/**', '**/.git/**', '**/playwright-report/**', '**/test-results/**'] } },
  build: { rollupOptions: { input: { main: 'index.html', app: 'app.html' } } },
})
