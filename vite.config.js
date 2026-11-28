import { defineConfig, loadEnv } from 'vite'
import handler from './api/ai.js'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'GEMINI_')
  for (const key of ['GEMINI_API_KEY', 'GEMINI_MODEL']) {
    if (env[key] !== undefined && process.env[key] === undefined) process.env[key] = env[key]
  }

  function installMiddleware(server) {
    server.middlewares.use((request, response, next) => {
      if (request.url?.split('?')[0] !== '/api/ai') return next()
      return handler(request, response)
    })
  }

  return {
    plugins: [{
      name: 'samajh-local-api',
      configureServer: installMiddleware,
      configurePreviewServer: installMiddleware,
    }],
  }
})
