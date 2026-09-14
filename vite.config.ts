import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import path from 'node:path'

function requireEnv(env: Record<string, string>, key: string): string {
  const value = env[key]?.trim()
  if (!value) {
    throw new Error(
      `Missing ${key}. Set it in .env.local (see .env.example) before running the dev server.`,
    )
  }
  return value
}

// Vite config — https://vitejs.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const devPort = parseInt(requireEnv(env, 'VITE_DEV_SERVER_PORT'), 10)
  const devHost = requireEnv(env, 'VITE_DEV_SERVER_HOST')

  if (!Number.isFinite(devPort) || devPort <= 0) {
    throw new Error('VITE_DEV_SERVER_PORT must be a positive integer in .env.local.')
  }

  return {
    plugins: [react(), tailwindcss()],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, './src'),
      },
    },
    server: {
      host: devHost,
      port: devPort,
      strictPort: true,
    },
    preview: {
      host: devHost,
      port: devPort,
    },
  }
})
