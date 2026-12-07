import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const apiTarget = (env.VITE_API_URL || 'https://poseidon-api-2foq.onrender.com').replace(
    /\/+$/,
    '',
  )

  return {
    plugins: [react(), tailwindcss()],
    server: {
      proxy: {
        '/api': {
          target: apiTarget,
          changeOrigin: true,
          secure: true,
        },
      },
    },
    build: {
      chunkSizeWarningLimit: 600,
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (!id.includes('node_modules')) return
            if (id.includes('node_modules/three') || id.includes('node_modules/@react-three')) {
              return 'three-vendor'
            }
            if (id.includes('node_modules/leaflet')) {
              return 'map-vendor'
            }
            if (id.includes('node_modules/@tanstack')) {
              return 'tanstack-vendor'
            }
            if (id.includes('node_modules/gsap') || id.includes('node_modules/lenis')) {
              return 'motion-vendor'
            }
            if (
              id.includes('node_modules/react') ||
              id.includes('node_modules/react-dom') ||
              id.includes('node_modules/react-router') ||
              id.includes('node_modules/scheduler')
            ) {
              return 'react-vendor'
            }
            if (
              id.includes('node_modules/@radix-ui') ||
              id.includes('node_modules/@iconify') ||
              id.includes('node_modules/zod') ||
              id.includes('node_modules/axios') ||
              id.includes('node_modules/zustand')
            ) {
              return 'ui-vendor'
            }
          },
        },
      },
    },
  }
})
