import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv, type Plugin } from 'vite'

/**
 * When the API lives on another origin (VITE_API_URL, e.g. the Render backend), open the
 * connection early so the booking form's first request doesn't pay for DNS + TLS.
 * `crossorigin` matches the CORS mode of our fetch calls, so the warmed connection gets reused.
 */
function preconnectApi(apiUrl: string | undefined): Plugin {
  return {
    name: 'preconnect-api',
    transformIndexHtml() {
      if (!apiUrl) return []
      const { origin } = new URL(apiUrl)
      return [{ tag: 'link', attrs: { rel: 'preconnect', href: origin, crossorigin: '' }, injectTo: 'head' }]
    },
  }
}

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_')
  return {
    plugins: [react(), tailwindcss(), preconnectApi(env.VITE_API_URL)],
    server: {
      proxy: {
        '/api': 'http://localhost:3001',
      },
    },
  }
})
