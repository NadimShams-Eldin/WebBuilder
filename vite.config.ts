import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    host: true,
    allowedHosts: ['.monkeycode-ai.live'],
  },
  preview: {
    host: true,
    allowedHosts: ['.monkeycode-ai.live'],
  },
  build: {
    rollupOptions: {
      output: {
        // Keep the vendor runtime and the locale dictionary out of the entry
        // chunk so the shell can start parsing app code sooner.
        manualChunks(id) {
          if (id.includes('node_modules/react') || id.includes('node_modules/scheduler'))
            return 'vendor-react'
          if (id.includes('node_modules/zustand')) return 'vendor-state'
          // i18n.ts plus the two dictionaries it imports (locales/ar, locales/en)
          if (id.includes('src/editor/i18n.ts') || id.includes('src/editor/locales/')) return 'i18n'
          return undefined
        },
      },
    },
  },
})
