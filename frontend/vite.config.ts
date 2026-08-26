import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')

  // In production CI/CD builds, fail fast if critical vars are missing
  if (mode === 'production') {
    const required = ['VITE_API_URL']
    const missing = required.filter((key) => !env[key])
    if (missing.length > 0) {
      throw new Error(
        `❌ PRODUCTION BUILD ABORTED. Missing required env variables:\n  ${missing.join('\n  ')}\n\n` +
        `Provide them via: VITE_API_URL=https://api.yourdomain.com npm run build`
      )
    }
  }

  return {
    plugins: [react()],
  }
})
