import { defineConfig, loadEnv } from 'vite'
import { existsSync, readFileSync } from 'node:fs'
import handler from './api/director'
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  for (const key of ['GROQ_API_KEY', 'GEMINI_API_KEY']) if (env[key]) process.env[key] = env[key]
  return {
    build: { chunkSizeWarningLimit: 1700 },
    plugins: [
      {
        name: 'public-demo',
        apply: 'build',
        generateBundle() {
          const file = 'submission/room404-demo.mp4'
          if (existsSync(file)) {
            this.emitFile({ type: 'asset', fileName: 'demo.mp4', source: readFileSync(file) })
          }
        },
      },
      {
        name: 'local-director',
        configureServer(server) {
          server.middlewares.use('/api/director', async (req, res) => {
            let body = ''
            for await (const chunk of req) {
              body += chunk
              if (body.length > 10000) {
                res.writeHead(413).end()
                return
              }
            }
            try {
              await handler(Object.assign(req, { body: JSON.parse(body || 'null') }), res)
            } catch {
              res.writeHead(400).end()
            }
          })
        },
      },
    ],
  }
})
